import PaymentRepository from "../repositories/payments-repositories.js";
import OrderRepository from "../../orders/repositories/orders-repositories.js";
import SettingsRepository from "../../settings/repositories/settings-repositories.js";
import BillsRepository from "../../bills/repositories/bills-repositories.js";
import response from "../../../utils/response.js";
import { InvariantError, NotFoundError } from "../../../exceptions/index.js";
import AuditLogService from "../../auditLogs/services/audit-log-service.js";

/**
 * Membuat inisialisasi pembayaran (Tunai atau QRIS Statis)
 */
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
        billId: order.bill_id || null,
      });
    } else if (paymentMethod === "QRIS") {
      // Menggunakan QRIS Statis kedai yang dikonfirmasi oleh Kasir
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
    }

    return response(res, 201, "Pembayaran berhasil diinisialisasi", {
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Konfirmasi Pembayaran Kasir (Mendukung Pembayaran Tunai & QRIS Statis)
 */
const confirmPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    const { amountTendered } = req.validated || {};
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
      if (amountTendered !== undefined && amountTendered !== null) {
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
        if (bill && bill.orders) {
          const allOrdersPaid = bill.orders.every(
            (o) => o.status === "PAID" || o.id === payment.order_id
          );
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

export {
  createPayment,
  confirmPayment,
  confirmPayment as confirmCashPayment,
  getPaymentByOrderId,
  getPaymentById,
};
