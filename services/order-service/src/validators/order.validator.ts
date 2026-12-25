import ApiError from "../utils/ApiError.js";

export const validateCreateOrder = (body: any) => {
  const items = body?.items;
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    throw ApiError.badRequest("items must contain 1-20 entries");
  }
  return items.map((item: any) => {
    const quantity = item?.quantity;
    if (typeof item?.productId !== "string" || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw ApiError.badRequest("each item needs productId and quantity (1-100)");
    }
    return { productId: item.productId as string, quantity: quantity as number };
  });
};
