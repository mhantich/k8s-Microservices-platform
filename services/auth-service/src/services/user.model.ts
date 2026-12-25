import prisma from "../config/prisma.js";

const publicSelect = {
  id: true,
  username: true,
  email: true,
  createdAt: true,
  updatedAt: true,
};

export const findByEmail = (email: string) =>
  prisma.user.findUnique({ where: { email } });

export const findByUsername = (username: string) =>
  prisma.user.findUnique({ where: { username }, select: { id: true } });

export const findById = (id: string) =>
  prisma.user.findUnique({ where: { id }, select: publicSelect });

export const create = ({
  username,
  email,
  passwordHash,
}: {
  username: string;
  email: string;
  passwordHash: string;
}) =>
  prisma.user.create({
    data: { username, email, passwordHash },
    select: publicSelect,
  });

export const toPublicUser = (user: any) => {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
};
