"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import {
  taskFeedbackSchema,
  taskSchema,
  taskSubmissionSchema,
} from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

function taskPaths(mentorshipId: string) {
  return [`/mentorships/${mentorshipId}`, "/dashboard"];
}

export async function createTask(
  mentorshipId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
    include: { learner: true, teachingSkill: { include: { skill: true } } },
  });
  if (!mentorship || mentorship.mentorId !== user.id) {
    return { ok: false, error: "Mentorship not found" };
  }
  if (mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { title, description, dueDate, resourceLink } = parsed.data;
  const task = await prisma.task.create({
    data: {
      mentorshipId,
      title,
      description: description || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      resourceLink: resourceLink || null,
    },
  });
  await createNotification(
    mentorship.learnerId,
    "NEW_TASK",
    "New task assigned",
    `${user.name} assigned "${title}" in ${mentorship.teachingSkill.skill.name}`,
    `/mentorships/${mentorshipId}?tab=tasks`
  );
  taskPaths(mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true, id: task.id };
}

export async function updateTask(
  taskId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { mentorship: true },
  });
  if (!task || task.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Task not found" };
  }
  if (task.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { title, description, dueDate, resourceLink } = parsed.data;
  await prisma.task.update({
    where: { id: taskId },
    data: {
      title,
      description: description || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      resourceLink: resourceLink || null,
    },
  });
  taskPaths(task.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  const user = await requireUser();
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { mentorship: true },
  });
  if (!task || task.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Task not found" };
  }
  if (task.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  await prisma.task.delete({ where: { id: taskId } });
  taskPaths(task.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function submitTask(
  taskId: string,
  input: unknown,
  file?: { filePath: string; fileName: string } | null
): Promise<ActionResult> {
  const user = await requireUser();
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { mentorship: true },
  });
  if (!task || task.mentorship.learnerId !== user.id) {
    return { ok: false, error: "Task not found" };
  }
  if (task.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  if (task.status === "COMPLETED") {
    return { ok: false, error: "This task has already been completed" };
  }
  const parsed = taskSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { text, link } = parsed.data;
  if (!text && !link && !file) {
    return { ok: false, error: "Add some text, a link, or a file" };
  }
  await prisma.taskSubmission.upsert({
    where: { taskId },
    create: {
      taskId,
      submittedById: user.id,
      text: text || null,
      link: link || null,
      filePath: file?.filePath ?? null,
      fileName: file?.fileName ?? null,
    },
    update: {
      submittedById: user.id,
      text: text || null,
      link: link || null,
      filePath: file?.filePath ?? null,
      fileName: file?.fileName ?? null,
    },
  });
  await prisma.task.update({
    where: { id: taskId },
    data: { status: "SUBMITTED", feedback: null },
  });
  await createNotification(
    task.mentorship.mentorId,
    "NEW_TASK",
    "Task submission awaiting review",
    `${user.name} submitted "${task.title}" for review`,
    `/mentorships/${task.mentorshipId}?tab=tasks`
  );
  taskPaths(task.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}

export async function reviewTask(
  taskId: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { mentorship: { include: { learner: true } } },
  });
  if (!task || task.mentorship.mentorId !== user.id) {
    return { ok: false, error: "Task not found" };
  }
  if (task.mentorship.status !== "ACTIVE") {
    return { ok: false, error: "This mentorship is completed" };
  }
  if (task.status !== "SUBMITTED") {
    return { ok: false, error: "There is no submission to review" };
  }
  const parsed = taskFeedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  await prisma.task.update({
    where: { id: taskId },
    data: { status: "COMPLETED", feedback: parsed.data.feedback },
  });
  await createNotification(
    task.mentorship.learnerId,
    "TASK_FEEDBACK",
    "Task feedback received",
    `${user.name} reviewed "${task.title}"`,
    `/mentorships/${task.mentorshipId}?tab=tasks`
  );
  taskPaths(task.mentorshipId).forEach((p) => revalidatePath(p));
  return { ok: true };
}