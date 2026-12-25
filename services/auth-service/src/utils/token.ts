import { createHash, randomUUID } from "node:crypto";
import type { Response } from "express";
import jwt from "jsonwebtoken";

export type TokenUser = { id: string };

const secret = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};

const REFRESH_DAYS = 7;

export const generateAccessToken = (user: TokenUser) =>
  jwt.sign({ sub: user.id }, secret("JWT_ACCESS_SECRET"), { expiresIn: "15m" });

export const generateRefreshToken = (user: TokenUser) => ({
  token: jwt.sign({ sub: user.id, jti: randomUUID() }, secret("JWT_REFRESH_SECRET"), { expiresIn: `${REFRESH_DAYS}d` }),
  expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000),
});

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const setRefreshTokenCookie = (res: Response, token: string, expires: Date) => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    sameSite: "strict",
    // Browsers drop Secure cookies over plain HTTP; turn this on once TLS is in place.
    secure: process.env.COOKIE_SECURE === "true",
    path: "/api/auth",
    expires,
  });
};
