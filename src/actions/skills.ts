"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import {
  skillCreateSchema,
  teachingSkillSchema,
} from "@/lib/validations";
import type { ActionResult } from "./profile";

function isPrismaForeignKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2003"
  );
}

export async function createSkill(input: unknown): Promise<
  ActionResult & { skillId?: string }
> {
  const user = await requireUser();
  const parsed = skillCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const name = parsed.data.name.trim();
  const existing = await prisma.skill.findFirst({
    where: { name: { equals: name } },
  });
  if (existing) {
    return { ok: true, skillId: existing.id };
  }
  const skill = await prisma.skill.create({ data: { name } });
  void user;
  return { ok: true, skillId: skill.id };
}

export async function createTeachingSkill(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = teachingSkillSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { skillId, description, pricingType, price, mode, availability } =
    parsed.data;

  const existing = await prisma.teachingSkill.findUnique({
    where: { userId_skillId: { userId: user.id, skillId } },
  });
  if (existing) {
    return { ok: false, error: "You already offer this skill" };
  }

  await prisma.teachingSkill.create({
    data: {
      userId: user.id,
      skillId,
      description: description || null,
      pricingType,
      price: pricingType === "PAID" ? price : null,
      mode,
      availability: availability || null,
    },
  });
  revalidatePath("/skills");
  revalidatePath("/users/[userId]", "page");
  revalidatePath("/discover");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateTeachingSkill(
  teachingSkillId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = teachingSkillSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const offering = await prisma.teachingSkill.findFirst({
    where: { id: teachingSkillId, userId: user.id },
  });
  if (!offering) {
    return { ok: false, error: "Offering not found" };
  }
  const { description, pricingType, price, mode, availability } = parsed.data;
  await prisma.teachingSkill.update({
    where: { id: teachingSkillId },
    data: {
      description: description || null,
      pricingType,
      price: pricingType === "PAID" ? price : null,
      mode,
      availability: availability || null,
    },
  });
  revalidatePath("/skills");
  revalidatePath("/users/[userId]", "page");
  revalidatePath("/discover");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteTeachingSkill(
  teachingSkillId: string
): Promise<ActionResult> {
  const user = await requireUser();
  const offering = await prisma.teachingSkill.findFirst({
    where: { id: teachingSkillId, userId: user.id },
  });
  if (!offering) {
    return { ok: false, error: "Offering not found" };
  }
  try {
    await prisma.teachingSkill.delete({ where: { id: teachingSkillId } });
  } catch (error: unknown) {
    if (isPrismaForeignKeyError(error)) {
      return {
        ok: false,
        error:
          "This offering is linked to a mentorship and cannot be removed.",
      };
    }
    throw error;
  }
  revalidatePath("/skills");
  revalidatePath("/users/[userId]", "page");
  revalidatePath("/discover");
  revalidatePath("/dashboard");
  return { ok: true };
}