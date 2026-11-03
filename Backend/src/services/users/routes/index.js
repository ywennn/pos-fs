import { Router } from "express";
import validate from "../../../middlewares/validate.js";
import { createUser } from "../controller/user-controller.js";
import { userSchema } from "../validator/index.js";
import guard from "../../../middlewares/guard.js";
import auth from "../../../middlewares/auth.js"
const router = Router();
router.post("/users", auth ,guard("ADMIN"), validate(userSchema), createUser);
export default router;
