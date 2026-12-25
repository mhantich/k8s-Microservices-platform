import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // P2002 = unique constraint: two concurrent requests passed the "does it exist?" check.
  const status = err.code === "P2002" ? 409 : (err.statusCode ?? 500);
  if (status >= 500) console.error(err);
  const message = status >= 500 ? "Internal server error" : err.code === "P2002" ? "Already exists" : err.message;
  res.status(status).json({ success: false, message });
};
