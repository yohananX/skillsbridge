import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/guards";

export async function GET(
  _request: Request,
  context: { params: Promise<{ mentorshipId: string }> }
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { mentorshipId } = await context.params;

  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
    select: { mentorId: true, learnerId: true },
  });
  if (
    !mentorship ||
    (mentorship.mentorId !== session.user.id && mentorship.learnerId !== session.user.id)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.message.findMany({
    where: { mentorshipId },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { id: true, name: true } } },
    take: 200,
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.name,
      content: m.content,
      filePath: m.filePath,
      fileName: m.fileName,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}