"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { planItemSchema } from "@/lib/validations";
import type { ActionResult } from "./profile";

async function getOwnedMentorship(mentorshipId: string, userId: string) {
  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
  });
  if (!mentorship || mentorship.mentorId !== userId) return null;
  return mentorship;
}

export async function createPlanItem(
  mentorshipId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const mentorship = await getOwnedMentorship(mentorshipId, user.id);
  if (!mentorship) return { ok: false, error: "Mentorship not found" };
  if (mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = planItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const last = await prisma.learningPlanItem.findFirst({
    where: { mentorshipId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  await prisma.learningPlanItem.create({
    data: {
      mentorshipId,
      title: parsed.data.title,
      position: (last?.position ?? 0) + 1,
    },
  });
  revalidatePath(`/mentorships/${mentorshipId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updatePlanItem(
  itemId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const item = await prisma.learningPlanItem.findUnique({
    where: { id: itemId },
    include: { mentorship: true },
  });
  if (!item || item.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Learning item not found" };
  }
  if (item.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = planItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  await prisma.learningPlanItem.update({
    where: { id: itemId },
    data: { title: parsed.data.title },
  });
  revalidatePath(`/mentorships/${item.mentorshipId}`);
  return { ok: true };
}

export async function deletePlanItem(itemId: string): Promise<ActionResult> {
  const user = await requireUser();
  const item = await prisma.learningPlanItem.findUnique({
    where: { id: itemId },
    include: { mentorship: true },
  });
  if (!item || item.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Learning item not found" };
  }
  if (item.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  await prisma.learningPlanItem.delete({ where: { id: itemId } });
  revalidatePath(`/mentorships/${item.mentorshipId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function movePlanItem(
  itemId: string,
  direction: "up" | "down"
): Promise<ActionResult> {
  const user = await requireUser();
  const item = await prisma.learningPlanItem.findUnique({
    where: { id: itemId },
    include: { mentorship: true },
  });
  if (!item || item.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Learning item not found" };
  }
  if (item.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const items = await prisma.learningPlanItem.findMany({
    where: { mentorshipId: item.mentorshipId },
    orderBy: { position: "asc" },
    select: { id: true, position: true },
  });
  const index = items.findIndex((i) => i.id === itemId);
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || targetIndex < 0 || targetIndex >= items.length) {
    return { ok: false, error: "Cannot move further" };
  }
  const target = items[targetIndex];
  await prisma.$transaction([
    prisma.learningPlanItem.update({
      where: { id: itemId },
      data: { position: target.position },
    }),
    prisma.learningPlanItem.update({
      where: { id: target.id },
      data: { position: item.position },
    }),
  ]);
  revalidatePath(`/mentorships/${item.mentorshipId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function setPlanItemStatus(
  itemId: string,
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED"
): Promise<ActionResult> {
  const user = await requireUser();
  const item = await prisma.learningPlanItem.findUnique({
    where: { id: itemId },
    include: { mentorship: true },
  });
  if (!item) {
    return { ok: false, error: "Learning item not found" };
  }
  const isMentor = item.mentorship.mentorId === user.id;
  const isLearner = item.mentorship.learnerId === user.id;
  if (!isMentor && !isLearner) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (item.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  if (isLearner && status === "COMPLETED" && !isMentor) {
    // Allow learner to mark in-progress or not-started, completion only by mentor.
    // Learners may request completion via the workspace; keep simple: mentor-only completion.
    return { ok: false, error: "Only the mentor can mark items as completed" };
  }
  await prisma.learningPlanItem.update({
    where: { id: itemId },
    data: { status },
  });
  revalidatePath(`/mentorships/${item.mentorshipId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}