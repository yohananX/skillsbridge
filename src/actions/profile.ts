"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { profileSchema } from "@/lib/validations";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, bio, location } = parsed.data;
  await prisma.user.update({
    where: { id: user.id },
    data: { name, bio: bio || null, location: location || null },
  });
  revalidatePath("/account");
  revalidatePath("/users/[userId]", "page");
  return { ok: true };
}