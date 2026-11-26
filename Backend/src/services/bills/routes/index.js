import { Router } from "express";
import auth, { optionalAuth } from "../../../middlewares/auth.js";
import guard from "../../../middlewares/guard.js";
import {
  createBill,
  getBillByCode,
  getBillById,
  getAllBills,
  mergeBills,
  closeBill,
} from "../controller/bills-controller.js";

const router = Router();

// Endpoint Kiosk (Public / Optional Auth)
router.post("/bills", optionalAuth, createBill);
router.get("/bills/code/:billCode", optionalAuth, getBillByCode);
router.get("/bills/:id", optionalAuth, getBillById);

// Endpoint Kasir (Auth + Guard Cashier / Admin)
router.get("/bills", auth, getAllBills);
router.post("/bills/merge", auth, guard("CASHIER", "ADMIN"), mergeBills);
router.patch("/bills/:id/close", auth, guard("CASHIER", "ADMIN"), closeBill);

export default router;
