"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

// Records that the user has seen the first-run intro, so it won't show again.
export async function completeOnboarding() {
  const user = await requireUser();
  if (user.onboardedAt) return;
  await prisma.user.update({
    where: { id: user.id },
    data: { onboardedAt: new Date() },
  });
}
