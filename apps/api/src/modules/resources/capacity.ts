import { prisma } from "../../lib/prisma.js";

export function computeRemainingUnlocks(
  maxUnlocks: number | null,
  unlockCount: number,
  activePending: number,
): number | null {
  if (maxUnlocks === null) return null;
  return Math.max(0, maxUnlocks - (unlockCount + activePending));
}

export async function getRemainingUnlocks(params: {
  resourceId: string;
  maxUnlocks: number | null;
  unlockCount: number;
  now?: Date;
}): Promise<number | null> {
  if (params.maxUnlocks === null) return null;
  const now = params.now ?? new Date();
  const activePending = await prisma.codiPayment.count({
    where: {
      resourceId: params.resourceId,
      status: "PENDING",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
  });
  return computeRemainingUnlocks(
    params.maxUnlocks,
    params.unlockCount,
    activePending,
  );
}
