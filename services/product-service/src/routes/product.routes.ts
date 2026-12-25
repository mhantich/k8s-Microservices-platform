import { Router } from "express";
import * as service from "../services/product.service.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => sendSuccess(res, 200, "Products", await service.listProducts())));
router.get("/:id", asyncHandler(async (req, res) => {
  const product = await service.getProduct(String(req.params.id));
  if (!product) throw ApiError.notFound("Product not found");
  return sendSuccess(res, 200, "Product", product);
}));

export default router;
