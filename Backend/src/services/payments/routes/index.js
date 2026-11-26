import { Router } from "express";
import validate from "../../../middlewares/validate.js";
import guard from "../../../middlewares/guard.js";
import auth, { optionalAuth } from "../../../middlewares/auth.js";
import {
  createPaymentSchema,
  confirmPaymentSchema,
} from "../validator/index.js";
import {
  createPayment,
  confirmPayment,
  getPaymentByOrderId,
  getPaymentById,
} from "../controller/payments-controller.js";

const router = Router();

// ================= PAYMENT CREATION (KIOSK & CASHIER) =================
router.post(
  "/payments",
  optionalAuth,
  validate(createPaymentSchema),
  createPayment
);

router.get(
  "/payments/order/:orderId",
  optionalAuth,
  getPaymentByOrderId
);

router.get(
  "/payments/:id",
  optionalAuth,
  getPaymentById
);

// ================= CASHIER CONFIRMATION ENDPOINTS =================
// Konfirmasi pembayaran umum (Tunai / QRIS Statis)
router.post(
  "/payments/:paymentId/confirm",
  auth,
  guard("CASHIER"),
  validate(confirmPaymentSchema),
  confirmPayment
);

// Alias kompatibilitas dengan frontend yang memanggil confirm-cash
router.post(
  "/payments/:paymentId/confirm-cash",
  auth,
  guard("CASHIER"),
  validate(confirmPaymentSchema),
  confirmPayment
);

export default router;
