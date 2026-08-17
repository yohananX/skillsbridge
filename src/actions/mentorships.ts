"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { agreementSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

function mentorshipPaths(id?: string) {
  return [
    "/dashboard",
    id ? `/mentorships/${id}` : null,
  ].filter(Boolean) as string[];
}

export async function activateMentorship(
  requestId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = agreementSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    include: {
      learner: true,
      mentor: true,
      teachingSkill: { include: { skill: true } },
    },
  });
  if (!request) {
    return { ok: false, error: "Request not found" };
  }
  if (request.learnerId !== user.id && request.mentorId !== user.id) {
    return { ok: false, error: "You are not part of this request" };
  }
  if (request.status !== "ACCEPTED") {
    return { ok: false, error: "The request must be accepted before activation" };
  }
  const existing = await prisma.mentorship.findUnique({
    where: { requestId },
  });
  if (existing) {
    return { ok: false, error: "This request has already been activated" };
  }

  const {
    goal,
    startDate,
    schedule,
    duration,
    pricingType,
    price,
    mode,
    note,
  } = parsed.data;

  const mentorship = await prisma.mentorship.create({
    data: {
      requestId,
      mentorId: request.mentorId,
      learnerId: request.learnerId,
      teachingSkillId: request.teachingSkillId,
      goal,
      startDate: new Date(startDate),
      schedule,
      duration: duration || null,
      pricingType,
      price: pricingType === "PAID" ? price : null,
      mode,
      note: note || null,
    },
  });

  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: { status: "AGREED" },
  });

  const otherId =
    user.id === request.mentorId ? request.learnerId : request.mentorId;
  await createNotification(
    otherId,
    "MENTORSHIP_ACTIVATED",
    "Mentorship started",
    `${user.name} activated your ${request.teachingSkill.skill.name} mentorship`,
    `/mentorships/${mentorship.id}`
  );

  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/requests/sent");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath(`/mentorships/${mentorship.id}`);
  return { ok: true, id: mentorship.id };
}

export async function completeMentorship(
  mentorshipId: string
): Promise<ActionResult> {
  const user = await requireUser();
  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
    include: {
      mentor: true,
      learner: true,
      teachingSkill: { include: { skill: true } },
    },
  });
  if (!mentorship) {
    return { ok: false, error: "Mentorship not found" };
  }
  if (mentorship.mentorId !== user.id && mentorship.learnerId !== user.id) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is not active" };
  }

  await prisma.mentorship.update({
    where: { id: mentorshipId },
    data: { status: "COMPLETED", completedAt: new Date() },
  });

  const otherId =
    user.id === mentorship.mentorId ? mentorship.learnerId : mentorship.mentorId;
  await createNotification(
    otherId,
    "MENTORSHIP_COMPLETED",
    "Mentorship completed",
    `${user.name} marked your ${mentorship.teachingSkill.skill.name} mentorship as completed`,
    `/mentorships/${mentorshipId}`
  );

  mentorshipPaths(mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}