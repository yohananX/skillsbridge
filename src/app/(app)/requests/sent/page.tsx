import Link from "next/link";
import { Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { EmptyState } from "@/components/empty-state";
import { RequestStatusBadge } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sent requests" };

export default async function SentRequestsPage() {
  const user = await requireUser();

  const requests = await prisma.mentorshipRequest.findMany({
    where: { learnerId: user.id },
    include: {
      mentor: { select: { id: true, name: true, location: true } },
      teachingSkill: { include: { skill: { select: { name: true } } } },
      mentorship: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sent requests</h1>
          <p className="text-sm text-muted-foreground">
            Mentorship requests you have sent to mentors.
          </p>
        </div>
        <Button render={<Link href="/discover" />} variant="outline" size="sm">
          Discover mentors
        </Button>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={<Send className="size-8" />}
          title="No requests sent yet"
          description="Find a mentor who teaches what you want to learn and send your first request."
          action={
            <Button render={<Link href="/discover" />}>Discover mentors</Button>
          }
        />
      ) : (
        <div className="grid gap-3">
          {requests.map((request) => (
            <Link
              key={request.id}
              href={
                request.mentorship
                  ? `/mentorships/${request.mentorship.id}`
                  : `/requests/${request.id}`
              }
              className="rounded-lg border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {request.mentor.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() ?? "")
                      .join("")}
                  </span>
                  <div>
                    <p className="font-medium">{request.mentor.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {request.teachingSkill.skill.name} • {formatDate(request.createdAt)}
                    </p>
                  </div>
                </div>
                <RequestStatusBadge status={request.status} />
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-muted-foreground">
                {request.goal}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}