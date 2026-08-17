"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { sessionSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

function sessionPaths(mentorshipId: string) {
  return [`/mentorships/${mentorshipId}`, "/dashboard"];
}

export async function createSession(
  mentorshipId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
    include: { teachingSkill: { include: { skill: true } } },
  });
  if (!mentorship) {
    return { ok: false, error: "Mentorship not found" };
  }
  if (mentorship.mentorId !== user.id && mentorship.learnerId !== user.id) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = sessionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { date, time, mode, meetingLink, location } = parsed.data;
  const session = await prisma.mentorshipSession.create({
    data: {
      mentorshipId,
      date: new Date(date),
      time: time || null,
      mode,
      meetingLink: meetingLink || null,
      location: location || null,
      createdById: user.id,
    },
  });
  const otherId =
    user.id === mentorship.mentorId ? mentorship.learnerId : mentorship.mentorId;
  await createNotification(
    otherId,
    "NEW_SESSION",
    "Session scheduled",
    `${user.name} scheduled a session for ${new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}${time ? ` at ${time}` : ""}`,
    `/mentorships/${mentorshipId}?tab=sessions`
  );
  sessionPaths(mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true, id: session.id };
}

export async function updateSession(
  sessionId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const session = await prisma.mentorshipSession.findUnique({
    where: { id: sessionId },
    include: { mentorship: true },
  });
  if (!session) {
    return { ok: false, error: "Session not found" };
  }
  const isMentor = session.mentorship.mentorId === user.id;
  const isLearner = session.mentorship.learnerId === user.id;
  if (!isMentor && !isLearner) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (session.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = sessionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { date, time, mode, meetingLink, location } = parsed.data;
  await prisma.mentorshipSession.update({
    where: { id: sessionId },
    data: {
      date: new Date(date),
      time: time || null,
      mode,
      meetingLink: meetingLink || null,
      location: location || null,
    },
  });
  sessionPaths(session.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function setSessionStatus(
  sessionId: string,
  status: "UPCOMING" | "COMPLETED" | "CANCELLED"
): Promise<ActionResult> {
  const user = await requireUser();
  const session = await prisma.mentorshipSession.findUnique({
    where: { id: sessionId },
    include: { mentorship: true },
  });
  if (!session) {
    return { ok: false, error: "Session not found" };
  }
  if (session.mentorship.mentorId !== user.id && session.mentorship.learnerId !== user.id) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (session.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  await prisma.mentorshipSession.update({
    where: { id: sessionId },
    data: { status },
  });
  sessionPaths(session.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function deleteSession(sessionId: string): Promise<ActionResult> {
  const user = await requireUser();
  const session = await prisma.mentorshipSession.findUnique({
    where: { id: sessionId },
    include: { mentorship: true },
  });
  if (!session) {
    return { ok: false, error: "Session not found" };
  }
  if (session.mentorship.mentorId !== user.id && session.mentorship.learnerId !== user.id) {
    return { ok: false, error: "You are not part of this mentorship" };
  }
  if (session.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  await prisma.mentorshipSession.delete({ where: { id: sessionId } });
  sessionPaths(session.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}