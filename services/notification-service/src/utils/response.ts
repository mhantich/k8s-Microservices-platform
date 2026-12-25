import type { Response } from "express";

export const sendSuccess = (res: Response, status: number, message: string, data?: unknown) =>
  res.status(status).json({ success: true, message, data });
