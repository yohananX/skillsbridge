import Link from "next/link";
import { Inbox } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { EmptyState } from "@/components/empty-state";
import { RequestStatusBadge } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentorship requests" };

export default async function RequestsPage() {
  const user = await requireUser();

  const requests = await prisma.mentorshipRequest.findMany({
    where: {
      mentorId: user.id,
      status: { in: ["PENDING", "CHANGES_REQUESTED", "ACCEPTED"] },
    },
    include: {
      learner: { select: { id: true, name: true, location: true } },
      teachingSkill: { include: { skill: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mentorship requests</h1>
          <p className="text-sm text-muted-foreground">
            Requests from learners who want to learn from you.
          </p>
        </div>
        <div className="flex gap-2">
          <Button render={<Link href="/requests/sent" />} variant="outline" size="sm">
            Sent requests
          </Button>
          <Button render={<Link href="/dashboard" />} variant="ghost" size="sm">
            Dashboard
          </Button>
        </div>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={<Inbox className="size-8" />}
          title="No incoming requests"
          description="When a learner requests mentorship from you, it will appear here. Add skills you can teach to start receiving requests."
          action={
            <Button render={<Link href="/skills" />} variant="outline">
              Add teaching skills
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3">
          {requests.map((request) => (
            <Link
              key={request.id}
              href={`/requests/${request.id}`}
              className="rounded-lg border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {request.learner.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() ?? "")
                      .join("")}
                  </span>
                  <div>
                    <p className="font-medium">
                      {request.learner.name}
                      {request.learner.location && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          {request.learner.location}
                        </span>
                      )}
                    </p>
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