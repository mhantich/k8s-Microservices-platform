import asyncHandler from "../utils/asyncHandler.js";
import { validateLogin, validateRegister } from "../utils/validate.js";
import * as userModel from "../services/user.model.js";
import ApiError from "../utils/ApiError.js";
import bcrypt from "bcryptjs";
import { sendSuccess } from "../utils/response.js";
import { generateAccessToken, generateRefreshToken, hashToken, setRefreshTokenCookie, type TokenUser } from "../utils/token.js";
import * as refreshTokenModel from "../services/refreshToken.model.js";
import type {Response } from "express";

const BCRYPT_ROUNDS = 12;

const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);
const issueTokens = async (res:Response, user:TokenUser) => {
  const accessToken = generateAccessToken(user);
  const { token, expiresAt } = generateRefreshToken(user);

  await refreshTokenModel.create({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt,
  });

  setRefreshTokenCookie(res,token, expiresAt);
  return accessToken;
};

export const register = asyncHandler(async (req, res) => {
  const { username, email, password } = validateRegister(req.body);

  if (await userModel.findByEmail(email)) {
    throw ApiError.conflict("Email is already registered");
  }
  if (await userModel.findByUsername(username)) {
    throw ApiError.conflict("Username is already taken");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await userModel.create({ username, email, passwordHash: hashedPassword });

  const accessToken = await issueTokens(res, user);

  return sendSuccess(res, 201, "User registered successfully", { user, accessToken });
});
export const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const user = await userModel.findByEmail(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !passwordMatches) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const accessToken = await issueTokens(res, user);

  return sendSuccess(res, 200, "Logged in successfully", {
    user: userModel.toPublicUser(user),
    accessToken,
  });
});