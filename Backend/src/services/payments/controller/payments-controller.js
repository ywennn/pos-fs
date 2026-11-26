import PaymentRepository from "../repositories/payments-repositories.js";
import OrderRepository from "../../orders/repositories/orders-repositories.js";
import MidtransService from "../services/midtrans-service.js";
import SettingsRepository from "../../settings/repositories/settings-repositories.js";
import BillsRepository from "../../bills/repositories/bills-repositories.js";
import response from "../../../utils/response.js";
import { InvariantError, NotFoundError } from "../../../exceptions/index.js";
import { io } from "../../../server.js";
import AuditLogService from "../../auditLogs/services/audit-log-service.js";

const createPayment = async (req, res, next) => {
  try {
    const { orderId, paymentMethod } = req.validated;

    const order = await OrderRepository.getOrderById(orderId);
    if (!order) {
      return next(new NotFoundError("Pesanan tidak ditemukan"));
    }

    if (order.status === "PAID" || order.status === "COMPLETED") {
      return next(new InvariantError("Pesanan sudah terbayar"));
    }
    if (order.status === "CANCELLED") {
      return next(new InvariantError("Pesanan sudah dibatalkan"));
    }

    // Cek jika sudah ada transaksi pembayaran pending untuk order ini
    const existingPayment = await PaymentRepository.getPaymentByOrderId(orderId);
    if (existingPayment && ["PENDING", "PENDING_CONFIRMATION"].includes(existingPayment.payment_status)) {
      // Jika metode sama, kembalikan pembayaran yang sudah ada
      if (existingPayment.payment_method === paymentMethod) {
        return response(res, 200, "Pembayaran sudah dibuat sebelumnya", {
          payment: existingPayment,
        });
      }
    }

    let payment;
    const amount = Number(order.total_amount);

    if (paymentMethod === "CASH") {
      payment = await PaymentRepository.createPayment({
        orderId,
        paymentMethod: "CASH",
        paymentProvider: "CASH",
        paymentStatus: "PENDING_CONFIRMATION",
        amount,
        paymentReference: order.order_number,
      });

      // Siarkan ke tablet kasir dan pelanggan via Socket.IO
      if (io) {
        io.of("/kiosk").emit("kiosk:cash-pending", {
          paymentId: payment.id,
          orderId: order.id,
          orderNumber: order.order_number,
          customerName: order.customer_name,
          amount,
        });

        if (order.kiosk_session_id) {
          io.of("/kiosk").to(`session:${order.kiosk_session_id}`).emit("kiosk:sync-event", {
            actionType: "PAYMENT_PENDING_CASH",
            payload: {
              paymentId: payment.id,
              orderId: order.id,
              orderNumber: order.order_number,
              customerName: order.customer_name,
              amount,
            },
            timestamp: new Date().toISOString(),
          });
        }
      }
    } else if (paymentMethod === "QRIS") {
      // Menggunakan QRIS Statis internal yang dikonfirmasi oleh Kasir
      const qrisSetting = await SettingsRepository.getSetting("static_qris_image_url");
      const qrCodeUrl = qrisSetting?.value || "/assets/qris-asooka.png";

      payment = await PaymentRepository.createPayment({
        orderId,
        paymentMethod: "QRIS",
        paymentProvider: "STATIC_QRIS",
        paymentStatus: "PENDING_CONFIRMATION",
        amount,
        paymentReference: order.order_number,
        qrCodeUrl,
        billId: order.bill_id || null,
      });

      // Siarkan ke tablet kasir dan pelanggan via Socket.IO
      if (io) {
        io.of("/kiosk").emit("kiosk:qris-pending", {
          paymentId: payment.id,
          orderId: order.id,
          orderNumber: order.order_number,
          customerName: order.customer_name,
          amount,
          qrCodeUrl,
        });

        if (order.kiosk_session_id) {
          io.of("/kiosk").to(`session:${order.kiosk_session_id}`).emit("kiosk:sync-event", {
            actionType: "PAYMENT_QRIS_DISPLAY",
            payload: {
              orderId: order.id,
              orderNumber: order.order_number,
              amount,
              qrCodeUrl: payment.qr_code_url,
            },
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    return response(res, 201, "Pembayaran berhasil diinisialisasi", {
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

const confirmCashPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    const { amountTendered } = req.validated;
    const cashierId = req.user?.id || null;

    const payment = await PaymentRepository.getPaymentById(paymentId);
    if (!payment) {
      return next(new NotFoundError("Pembayaran tidak ditemukan"));
    }

    if (payment.payment_status === "PAID") {
      return next(new InvariantError("Pembayaran ini sudah dikonfirmasi"));
    }

    const billAmount = Number(payment.amount);
    let changeAmount = 0;

    if (payment.payment_method === "CASH") {
      if (amountTendered !== undefined) {
        if (Number(amountTendered) < billAmount) {
          return next(new InvariantError("Uang yang diterima kurang dari total tagihan"));
        }
        changeAmount = Number(amountTendered) - billAmount;
      }
    }

    const updatedPayment = await PaymentRepository.updatePaymentStatus(paymentId, {
      paymentStatus: "PAID",
      paidAt: new Date(),
      confirmedBy: cashierId,
    });

    // Jika terhubung ke Bill, periksa apakah seluruh order di bill ini sudah lunas
    if (payment.bill_id) {
      try {
        const bill = await BillsRepository.getBillById(payment.bill_id);
        if (bill) {
          const allOrdersPaid = bill.orders.every((o) => o.status === "PAID" || o.id === payment.order_id);
          if (allOrdersPaid) {
            await BillsRepository.closeBill(payment.bill_id, { status: "PAID" });
          }
        }
      } catch (e) {
        console.error("Gagal update status bill saat konfirmasi payment:", e);
      }
    }

    AuditLogService.recordActivity(req, {
      action: "CONFIRM_PAYMENT",
      module: "PAYMENTS",
      entityType: "PAYMENT",
      entityId: paymentId,
      description: `Konfirmasi pembayaran (${payment.payment_method}) untuk Order '${payment.order_number}' sebesar Rp ${billAmount.toLocaleString("id-ID")}`,
      newData: {
        amount: billAmount,
        amountTendered: amountTendered || billAmount,
        change: changeAmount,
        method: payment.payment_method,
      },
    });

    // Beritahu tablet pelanggan dan kasir bahwa pembayaran telah diterima
    if (io) {
      io.of("/kiosk").emit("kiosk:payment-success", {
        orderId: payment.order_id,
        orderNumber: payment.order_number,
        paymentMethod: payment.payment_method,
        amount: billAmount,
        change: changeAmount,
      });

      if (payment.kiosk_session_id) {
        io.of("/kiosk").to(`session:${payment.kiosk_session_id}`).emit("kiosk:sync-event", {
          actionType: "PAYMENT_SUCCESS",
          payload: {
            orderId: payment.order_id,
            orderNumber: payment.order_number,
            paymentMethod: payment.payment_method,
            amount: billAmount,
            amountTendered: amountTendered || billAmount,
            change: changeAmount,
          },
          timestamp: new Date().toISOString(),
        });
      }
    }

    return response(res, 200, `Pembayaran ${payment.payment_method} berhasil dikonfirmasi`, {
      payment: updatedPayment,
      change: changeAmount,
    });
  } catch (error) {
    return next(error);
  }
};

const getPaymentByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const payment = await PaymentRepository.getPaymentByOrderId(orderId);
    if (!payment) {
      return next(new NotFoundError("Pembayaran untuk pesanan ini tidak ditemukan"));
    }

    return response(res, 200, "Berhasil mendapatkan pembayaran", {
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payment = await PaymentRepository.getPaymentById(id);
    if (!payment) {
      return next(new NotFoundError("Pembayaran tidak ditemukan"));
    }

    return response(res, 200, "Berhasil mendapatkan pembayaran", {
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

// ================= MIDTRANS WEBHOOK =================
const handleMidtransWebhook = async (req, res, next) => {
  try {
    const payload = req.body;
    const {
      order_id: orderNumber,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: transactionStatus,
      fraud_status: fraudStatus,
      transaction_id: transactionId,
    } = payload;

    console.log(`[Midtrans Webhook] Menerima event untuk Order: ${orderNumber}, Status: ${transactionStatus}`);

    // Cek jika ini adalah tes notifikasi dari Dashboard Midtrans ("Test notification URL")
    const isTestNotification = typeof orderNumber === "string" && orderNumber.startsWith("payment_notif_test_");
    if (isTestNotification) {
      console.log("[Midtrans Webhook] Test notification URL dari Dashboard Midtrans berhasil diterima!");
      return res.status(200).json({
        status: "success",
        message: "Test notification received successfully",
      });
    }

    // 1. Verifikasi Signature — bypass untuk simulasi lokal (transaction_id dimulai "SIM-")
    const isSimulation = typeof transactionId === "string" && transactionId.startsWith("SIM-");

    if (!isSimulation) {
      const isValidSignature = MidtransService.verifySignature({
        orderId: orderNumber,
        statusCode,
        grossAmount,
        signatureKey,
      });

      if (!isValidSignature) {
        console.error("[Midtrans Webhook] Signature key tidak valid!");
        return res.status(400).json({ status: "fail", message: "Invalid signature key" });
      }
    } else {
      console.log(`[Midtrans Webhook] Mode simulasi terdeteksi (${transactionId}), signature bypass.`);
    }

    // 2. Cari data pembayaran berdasarkan paymentReference / orderNumber
    const payment = await PaymentRepository.getPaymentByReference(orderNumber);
    const paymentId = payment ? payment.id : null;

    // 3. Catat notifikasi ke tabel payment_webhook_events
    const eventType = `notification:${transactionStatus}`;
    const isAlreadyProcessed = await PaymentRepository.isWebhookProcessed(transactionId, eventType);

    if (isAlreadyProcessed) {
      console.log(`[Midtrans Webhook] Event ${eventType} dengan ID ${transactionId} sudah diproses sebelumnya.`);
      return res.status(200).json({ status: "success", message: "Event already processed" });
    }

    const webhookRecord = await PaymentRepository.saveWebhookEvent({
      paymentId,
      eventType,
      transactionId,
      payload,
      isProcessed: false,
    });

    if (!payment) {
      console.warn(`[Midtrans Webhook] Data pembayaran untuk ${orderNumber} tidak ditemukan`);
      return res.status(200).json({ status: "success", message: "Payment record not found" });
    }

    // 4. Petakan status Midtrans ke Payment Status
    let targetPaymentStatus = payment.payment_status;

    if (
      transactionStatus === "settlement" ||
      (transactionStatus === "capture" && fraudStatus === "accept")
    ) {
      targetPaymentStatus = "PAID";
    } else if (transactionStatus === "expire") {
      targetPaymentStatus = "EXPIRED";
    } else if (["deny", "cancel", "failure"].includes(transactionStatus)) {
      targetPaymentStatus = "FAILED";
    }

    // 5. Update status pembayaran & pesanan
    const updatedPayment = await PaymentRepository.updatePaymentStatus(payment.id, {
      paymentStatus: targetPaymentStatus,
      transactionId,
      paidAt: targetPaymentStatus === "PAID" ? new Date() : null,
    });

    await PaymentRepository.markWebhookProcessed(webhookRecord.id);

    // 6. Siarkan notifikasi pembayaran real-time ke tablet Kasir & Pelanggan via Socket.IO
    if (io) {
      if (targetPaymentStatus === "PAID") {
        io.of("/kiosk").emit("kiosk:payment-success", {
          orderId: payment.order_id,
          orderNumber: payment.order_number,
          paymentMethod: "QRIS",
          amount: Number(payment.amount),
        });
      }

      if (payment.kiosk_session_id) {
        const room = `session:${payment.kiosk_session_id}`;
        if (targetPaymentStatus === "PAID") {
          io.of("/kiosk").to(room).emit("kiosk:sync-event", {
            actionType: "PAYMENT_SUCCESS",
            payload: {
              orderId: payment.order_id,
              orderNumber: payment.order_number,
              paymentMethod: "QRIS",
              amount: Number(payment.amount),
            },
            timestamp: new Date().toISOString(),
          });
        } else if (["FAILED", "EXPIRED"].includes(targetPaymentStatus)) {
          io.of("/kiosk").to(room).emit("kiosk:sync-event", {
            actionType: "PAYMENT_FAILED",
            payload: {
              orderId: payment.order_id,
              orderNumber: payment.order_number,
              status: targetPaymentStatus,
            },
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    return res.status(200).json({
      status: "success",
      message: "Notification handled successfully",
    });
  } catch (error) {
    console.error("[Midtrans Webhook Error]", error);
    return res.status(500).json({ status: "error", message: "Internal server error" });
  }
};

// ================= SIMULASI SANDBOX (DEV ONLY) =================
const simulateSandboxPayment = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    // Cari payment berdasarkan orderId
    const payment = await PaymentRepository.getPaymentByOrderId(orderId);
    if (!payment) {
      return next(new NotFoundError("Pembayaran tidak ditemukan untuk pesanan ini"));
    }

    if (payment.payment_status === "PAID") {
      return response(res, 200, "Pembayaran sudah terbayar", { payment });
    }

    const orderNumber = payment.payment_reference || payment.order_number;

    // Coba simulasi via Midtrans Sandbox API
    let midtransStatus = null;
    try {
      midtransStatus = await MidtransService.simulateSandboxSettlement(orderNumber);
    } catch (err) {
      console.warn("[Simulasi] Midtrans sandbox API gagal:", err.message);
    }

    // Jika Midtrans sandbox berhasil settlement, ambil data dari status response
    if (midtransStatus && midtransStatus.transaction_status === "settlement") {
      // Update payment lokal
      const updatedPayment = await PaymentRepository.updatePaymentStatus(payment.id, {
        paymentStatus: "PAID",
        transactionId: midtransStatus.transaction_id || payment.transaction_id,
        paidAt: new Date(),
      });

      // Broadcast via Socket.IO
      if (io) {
        io.of("/kiosk").emit("kiosk:payment-success", {
          orderId: payment.order_id,
          orderNumber,
          paymentMethod: payment.payment_method,
          amount: Number(payment.amount),
        });
      }

      return response(res, 200, "Pembayaran berhasil disimulasikan via Midtrans Sandbox", {
        payment: updatedPayment,
        midtransStatus,
      });
    }

    // Fallback: langsung update di DB lokal (simulasi murni tanpa Midtrans)
    const updatedPayment = await PaymentRepository.updatePaymentStatus(payment.id, {
      paymentStatus: "PAID",
      transactionId: `SIM-${Date.now()}`,
      paidAt: new Date(),
    });

    if (io) {
      io.of("/kiosk").emit("kiosk:payment-success", {
        orderId: payment.order_id,
        orderNumber,
        paymentMethod: payment.payment_method,
        amount: Number(payment.amount),
      });
    }

    return response(res, 200, "Pembayaran berhasil disimulasikan (lokal)", {
      payment: updatedPayment,
      note: "Midtrans sandbox approve tidak tersedia untuk QRIS, status lokal di-update langsung.",
    });
  } catch (error) {
    return next(error);
  }
};

export {
  createPayment,
  confirmCashPayment,
  getPaymentByOrderId,
  getPaymentById,
  handleMidtransWebhook,
  simulateSandboxPayment,
};
