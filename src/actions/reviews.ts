"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { reviewSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

export async function createReview(
  mentorshipId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
  });
  if (!mentorship) {
    return { ok: false, error: "Mentorship not found" };
  }
  if (mentorship.learnerId !== user.id) {
    return { ok: false, error: "Only the learner can review this mentorship" };
  }
  if (mentorship.status !== "COMPLETED") {
    return { ok: false, error: "Mentorship must be completed before reviewing" };
  }
  const existing = await prisma.review.findUnique({
    where: { mentorshipId },
  });
  if (existing) {
    return { ok: false, error: "This mentorship has already been reviewed" };
  }
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { rating, text } = parsed.data;
  const teachingSkill = await prisma.teachingSkill.findUnique({
    where: { id: mentorship.teachingSkillId },
    select: { skillId: true },
  });
  if (!teachingSkill) {
    return { ok: false, error: "The skill for this mentorship no longer exists" };
  }
  await prisma.review.create({
    data: {
      mentorshipId,
      mentorId: mentorship.mentorId,
      learnerId: user.id,
      skillId: teachingSkill.skillId,
      rating,
      text: text || null,
    },
  });
  await createNotification(
    mentorship.mentorId,
    "REVIEW_RECEIVED",
    "You received a review",
    `${user.name} rated you ${rating} of 5 stars`,
    `/users/${mentorship.mentorId}`
  );
  revalidatePath(`/mentorships/${mentorshipId}`);
  revalidatePath("/users/[userId]", "page");
  revalidatePath("/dashboard");
  return { ok: true };
}