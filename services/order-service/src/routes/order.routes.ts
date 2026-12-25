import { Router } from "express";
import { create, getOne, list } from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);
router.post("/", create);
router.get("/", list);
router.get("/:id", getOne);

export default router;
