import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import type { StringValue } from "ms";

export const REFRESH_COOKIE_NAME = "refreshToken";

export interface TokenUser {
  id: string;
}


const isProduction = (): boolean => {
  return process.env.NODE_ENV === "production";
};

const requireEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

// ---------- Access token ----------

export const generateAccessToken = (user: TokenUser): string => {
  return jwt.sign(
    { sub: user.id },
    requireEnv("JWT_ACCESS_SECRET"),
    {
      expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || "15m") as StringValue,
    }
  );
};

export const verifyAccessToken = (token: string): jwt.JwtPayload | string => {
  return jwt.verify(token, requireEnv("JWT_ACCESS_SECRET"));
};

// ---------- Refresh token ----------

interface GeneratedRefreshToken {
  token: string;
  expiresAt: Date;
}

export const generateRefreshToken = (
  user: TokenUser
): GeneratedRefreshToken => {
  const token = jwt.sign(
    {
      sub: user.id,
      jti: crypto.randomUUID(),
    },
    requireEnv("JWT_REFRESH_SECRET"),
    {
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as StringValue,
    }
  );

  const decoded = jwt.decode(token);

  if (!decoded || typeof decoded === "string" || !decoded.exp) {
    throw new Error("Failed to generate refresh token expiration");
  }

  return {
    token,
    expiresAt: new Date(decoded.exp * 1000),
  };
};

export const verifyRefreshToken = (
  token: string
): jwt.JwtPayload | string => {
  return jwt.verify(token, requireEnv("JWT_REFRESH_SECRET"));
};

// ---------- Token hashing ----------

export const hashToken = (token: string): string => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// ---------- Cookie helpers ----------

const cookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: (process.env.COOKIE_SAMESITE || "lax") as
    | "lax"
    | "strict"
    | "none",
  path: "/api/auth",
});

export const setRefreshTokenCookie = (
  res: Response,
  token: string,
  expiresAt: Date
): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: Math.max(expiresAt.getTime() - Date.now(), 0),
  });
};

export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions());
};