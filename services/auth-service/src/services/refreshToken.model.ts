import { prisma } from "../config/prisma.js";

export const create = ({
  tokenHash,
  userId,
  expiresAt,
}: {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}) =>
  prisma.refreshToken.create({
    data: { tokenHash, userId, expiresAt },
  });

export const findByHash = (tokenHash: string) =>
  prisma.refreshToken.findUnique({ where: { tokenHash } });

export const revokeIfActive = async (tokenHash: string) => {
  const { count } = await prisma.refreshToken.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: {
      revokedAt: new Date(),
    },
  });
  console.log(`Revoke refresh token: ${tokenHash}, count: ${count}`);

  return count;
};
export const revokeAllForUser = (userId: string) =>
  prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

// Housekeeping helper: remove tokens that are expired or revoked.
export const deleteExpiredOrRevoked = () =>
  prisma.refreshToken.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: new Date() } }, { revokedAt: { not: null } }],
    },
  });
