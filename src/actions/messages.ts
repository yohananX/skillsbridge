"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { messageSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import type { ActionResult } from "./profile";

export async function sendMessage(
  mentorshipId: string,
  input: unknown,
  file?: { filePath: string; fileName: string } | null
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
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (!parsed.data.content && !file) {
    return { ok: false, error: "Message cannot be empty" };
  }
  await prisma.message.create({
    data: {
      mentorshipId,
      senderId: user.id,
      content: parsed.data.content || "",
      filePath: file?.filePath ?? null,
      fileName: file?.fileName ?? null,
    },
  });
  const otherId =
    user.id === mentorship.mentorId ? mentorship.learnerId : mentorship.mentorId;
  await createNotification(
    otherId,
    "NEW_MESSAGE",
    "New message",
    `${user.name} sent a message in ${mentorship.teachingSkill.skill.name}`,
    `/mentorships/${mentorshipId}?tab=messages`
  );
  revalidatePath(`/mentorships/${mentorshipId}`);
  return { ok: true };
}