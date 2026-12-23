import type { ErrorRequestHandler } from "express";
import ApiError from "../utils/ApiError.js";

const isProduction = (): boolean => process.env.NODE_ENV === "production";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err?.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body too large";
  } else if (err?.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  } else if (err?.name === "JsonWebTokenError" || err?.name === "NotBeforeError") {
    statusCode = 401;
    message = "Invalid token";
  } else if (typeof err?.code === "string" && /^P\d{4}$/.test(err.code)) {
    // Prisma known request errors
    switch (err.code) {
      case "P2002": {
        statusCode = 409;
        const target = JSON.stringify(err.meta ?? {}).toLowerCase();

        if (target.includes("email")) message = "Email is already registered";
        else if (target.includes("username")) message = "Username is already taken";
        else message = "A record with these values already exists";
        break;
      }

      case "P2025":
        statusCode = 404;
        message = "Resource not found";
        break;

      case "P2003":
        statusCode = 400;
        message = "Related resource does not exist";
        break;

      default:
        statusCode = 500;
        message = "Internal server error";
    }
  } else if (err?.name === "PrismaClientValidationError") {
    statusCode = 400;
    message = "Invalid request data";
  }

  if (statusCode >= 500) {
    if (isProduction()) {
      console.error(
        `[${req.method}] ${req.originalUrl} -> ${err?.name}: ${err?.message}`
      );
    } else {
      console.error(err);
    }
  }

  const body: {
    success: boolean;
    message: string;
    data: null;
    errors?: unknown;
    stack?: string;
  } = {
    success: false,
    message,
    data: null,
  };

  if (errors) body.errors = errors;

  if (!isProduction() && statusCode >= 500) {
    body.stack = err?.stack;
  }

  res.status(statusCode).json(body);
};