import { NotificationType } from "@/generated/prisma/client";
import { prisma } from "./prisma";

export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  message?: string,
  href?: string
) {
  try {
    await prisma.notification.create({
      data: { userId, type, title, message, href },
    });
  } catch (error) {
    console.error("Failed to create notification", error);
  }
}