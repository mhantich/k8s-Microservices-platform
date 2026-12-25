import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";

export const authenticate: RequestHandler = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  try {
    const payload = jwt.verify(token ?? "", process.env.JWT_ACCESS_SECRET!, { algorithms: ["HS256"] });
    res.locals.userId = (payload as jwt.JwtPayload).sub;
    next();
  } catch {
    next(ApiError.unauthorized("Invalid or missing token"));
  }
};
