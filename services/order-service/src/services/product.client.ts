import ApiError from "../utils/ApiError.js";

const BASE = process.env.PRODUCT_SERVICE_URL ?? "http://localhost:3003";

// Names and prices come from the Product Service, never from the browser.
export const getProduct = async (id: string) => {
  const response = await fetch(`${BASE}/api/products/${encodeURIComponent(id)}`, {
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  if (response?.status === 404) throw ApiError.badRequest(`Unknown product: ${id}`);
  if (!response?.ok) throw new ApiError(503, "Product service unavailable");
  const body = (await response.json()) as { data: { name: string; price: string } };
  return body.data;
};
