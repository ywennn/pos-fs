import { Router } from "express";
import auth, { optionalAuth } from "../../../middlewares/auth.js";
import guard from "../../../middlewares/guard.js";
import { getSettings, updateSettings } from "../controller/settings-controller.js";

const router = Router();

router.get("/settings", optionalAuth, getSettings);
router.put("/settings", auth, guard("ADMIN"), updateSettings);

export default router;
