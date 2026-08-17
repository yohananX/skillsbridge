"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { mentorshipRequestSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

function requestPaths(requestId?: string) {
  return [
    "/dashboard",
    "/requests",
    "/requests/sent",
    requestId ? `/requests/${requestId}` : null,
  ].filter(Boolean) as string[];
}

export async function createRequest(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = mentorshipRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const {
    teachingSkillId,
    goal,
    whatToLearn,
    preferredSchedule,
    deliveryPreference,
    message,
  } = parsed.data;

  const teachingSkill = await prisma.teachingSkill.findUnique({
    where: { id: teachingSkillId },
    include: { user: true, skill: true },
  });
  if (!teachingSkill) {
    return { ok: false, error: "This offering no longer exists" };
  }
  if (teachingSkill.userId === user.id) {
    return { ok: false, error: "You cannot request mentorship from yourself" };
  }

  const request = await prisma.mentorshipRequest.create({
    data: {
      learnerId: user.id,
      mentorId: teachingSkill.userId,
      teachingSkillId,
      goal,
      whatToLearn,
      preferredSchedule,
      deliveryPreference,
      message: message || null,
    },
  });

  await createNotification(
    teachingSkill.userId,
    "NEW_REQUEST",
    "New mentorship request",
    `${user.name} requested ${teachingSkill.skill.name} mentorship`,
    `/requests/${request.id}`
  );

  revalidatePath("/dashboard");
  revalidatePath("/requests/sent");
  return { ok: true, id: request.id };
}

export async function acceptRequest(requestId: string): Promise<ActionResult> {
  const user = await requireUser();
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    include: { learner: true, teachingSkill: { include: { skill: true } } },
  });
  if (!request || request.mentorId !== user.id) {
    return { ok: false, error: "Request not found" };
  }
  if (request.status !== "PENDING") {
    return { ok: false, error: "This request can no longer be accepted" };
  }
  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: { status: "ACCEPTED", note: null },
  });
  await createNotification(
    request.learnerId,
    "REQUEST_ACCEPTED",
    "Mentorship request accepted",
    `${user.name} accepted your request for ${request.teachingSkill.skill.name}`,
    `/requests/${requestId}`
  );
  requestPaths(requestId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function declineRequest(
  requestId: string,
  reason?: string
): Promise<ActionResult> {
  const user = await requireUser();
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    include: { learner: true, teachingSkill: { include: { skill: true } } },
  });
  if (!request || request.mentorId !== user.id) {
    return { ok: false, error: "Request not found" };
  }
  if (!["PENDING", "CHANGES_REQUESTED"].includes(request.status)) {
    return { ok: false, error: "This request can no longer be declined" };
  }
  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: { status: "DECLINED", note: reason || null },
  });
  await createNotification(
    request.learnerId,
    "REQUEST_DECLINED",
    "Mentorship request declined",
    `${user.name} declined your request${reason ? `: ${reason}` : ""}`,
    `/requests/${requestId}`
  );
  requestPaths(requestId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function requestChanges(
  requestId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.mentorId !== user.id) {
    return { ok: false, error: "Request not found" };
  }
  if (request.status !== "PENDING") {
    return { ok: false, error: "This request can no longer be changed" };
  }
  const parsed = mentorshipRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { goal, whatToLearn, preferredSchedule, deliveryPreference, message } =
    parsed.data;
  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: {
      goal,
      whatToLearn,
      preferredSchedule,
      deliveryPreference,
      message: message || null,
      status: "CHANGES_REQUESTED",
    },
  });
  await createNotification(
    request.learnerId,
    "CHANGES_REQUESTED",
    "Mentorship request updated",
    `${user.name} proposed changes to your request`,
    `/requests/${requestId}`
  );
  requestPaths(requestId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function acceptChanges(requestId: string): Promise<ActionResult> {
  const user = await requireUser();
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    include: { mentor: true, teachingSkill: { include: { skill: true } } },
  });
  if (!request || request.learnerId !== user.id) {
    return { ok: false, error: "Request not found" };
  }
  if (request.status !== "CHANGES_REQUESTED") {
    return { ok: false, error: "There are no proposed changes to accept" };
  }
  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: { status: "ACCEPTED" },
  });
  await createNotification(
    request.mentorId,
    "REQUEST_ACCEPTED",
    "Learner accepted your terms",
    `${user.name} accepted your proposed changes for ${request.teachingSkill.skill.name}`,
    `/requests/${requestId}`
  );
  requestPaths(requestId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function resubmitRequest(
  requestId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
  });
  if (!request || request.learnerId !== user.id) {
    return { ok: false, error: "Request not found" };
  }
  if (request.status !== "CHANGES_REQUESTED") {
    return { ok: false, error: "This request is not awaiting revision" };
  }
  const parsed = mentorshipRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { goal, whatToLearn, preferredSchedule, deliveryPreference, message } =
    parsed.data;
  await prisma.mentorshipRequest.update({
    where: { id: requestId },
    data: {
      goal,
      whatToLearn,
      preferredSchedule,
      deliveryPreference,
      message: message || null,
      status: "PENDING",
    },
  });
  await createNotification(
    request.mentorId,
    "NEW_REQUEST",
    "Revised mentorship request",
    `${user.name} revised and resubmitted their request`,
    `/requests/${requestId}`
  );
  requestPaths(requestId).forEach((p) => revalidatePath(p));
  return { ok: true };
}