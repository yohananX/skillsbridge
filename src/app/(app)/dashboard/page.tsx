import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MentorshipStatusBadge,
  RequestStatusBadge,
  SessionStatusBadge,
  TaskStatusBadge,
} from "@/components/labels";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();

  const [learning, mentoring, incomingRequests, sentRequests] =
    await Promise.all([
      prisma.mentorship.findMany({
        where: { learnerId: user.id },
        orderBy: { updatedAt: "desc" },
        include: {
          mentor: { select: { id: true, name: true } },
          teachingSkill: { include: { skill: { select: { name: true } } } },
        },
      }),
      prisma.mentorship.findMany({
        where: { mentorId: user.id },
        orderBy: { updatedAt: "desc" },
        include: {
          learner: { select: { id: true, name: true } },
          teachingSkill: { include: { skill: { select: { name: true } } } },
        },
      }),
      prisma.mentorshipRequest.findMany({
        where: { mentorId: user.id, status: "PENDING" },
        orderBy: { createdAt: "desc" },
        include: {
          learner: { select: { id: true, name: true } },
          teachingSkill: { include: { skill: { select: { name: true } } } },
        },
      }),
      prisma.mentorshipRequest.findMany({
        where: { learnerId: user.id, status: { not: "AGREED" } },
        orderBy: { createdAt: "desc" },
        include: {
          mentor: { select: { id: true, name: true } },
          teachingSkill: { include: { skill: { select: { name: true } } } },
        },
        take: 5,
      }),
    ]);

  const [upcomingSessions, openTasks] = await Promise.all([
    prisma.mentorshipSession.findMany({
      where: {
        status: "UPCOMING",
        mentorship: {
          OR: [{ mentorId: user.id }, { learnerId: user.id }],
        },
      },
      orderBy: { date: "asc" },
      take: 5,
      include: {
        mentorship: {
          include: { teachingSkill: { include: { skill: true } } },
        },
      },
    }),
    prisma.task.findMany({
      where: {
        status: { not: "COMPLETED" },
        mentorship: {
          OR: [{ mentorId: user.id }, { learnerId: user.id }],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        mentorship: {
          include: { teachingSkill: { include: { skill: true } } },
        },
      },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your mentorships, requests, and upcoming activity in one place.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Learning</CardTitle>
            <CardDescription>
              Mentorships where you are the learner.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {learning.length === 0 ? (
              <EmptyState
                title="You're not learning yet"
                description="Discover mentors and request mentorship."
                action={
                  <Link
                    href="/discover"
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Find a mentor
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-2">
                {learning.map((m) => (
                  <Link
                    key={m.id}
                    href={`/mentorships/${m.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">
                        {m.teachingSkill.skill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        with {m.mentor.name}
                        {m.startDate ? ` • started ${formatDate(m.startDate)}` : ""}
                      </p>
                    </div>
                    <MentorshipStatusBadge status={m.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mentoring</CardTitle>
            <CardDescription>
              Mentorships where you are the mentor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mentoring.length === 0 ? (
              <EmptyState
                title="You're not mentoring yet"
                description="Share your skills to start receiving requests."
                action={
                  <Link
                    href="/skills"
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Offer a skill
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-2">
                {mentoring.map((m) => (
                  <Link
                    key={m.id}
                    href={`/mentorships/${m.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">
                        {m.teachingSkill.skill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        mentoring {m.learner.name}
                        {m.startDate ? ` • started ${formatDate(m.startDate)}` : ""}
                      </p>
                    </div>
                    <MentorshipStatusBadge status={m.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Incoming requests</CardTitle>
            <CardDescription>
              Learners waiting for your decision.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {incomingRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No pending requests.
              </p>
            ) : (
              <div className="grid gap-2">
                {incomingRequests.map((r) => (
                  <Link
                    key={r.id}
                    href={`/requests/${r.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">
                        {r.teachingSkill.skill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        from {r.learner.name}
                      </p>
                    </div>
                    <RequestStatusBadge status={r.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Requests you sent</CardTitle>
            <CardDescription>
              Track the status of your mentorship requests.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No requests in flight.
              </p>
            ) : (
              <div className="grid gap-2">
                {sentRequests.map((r) => (
                  <Link
                    key={r.id}
                    href={`/requests/${r.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">
                        {r.teachingSkill.skill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        to {r.mentor.name}
                      </p>
                    </div>
                    <RequestStatusBadge status={r.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upcoming sessions</CardTitle>
            <CardDescription>
              Your next scheduled calls and meetings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing scheduled. Plan sessions inside your mentorships.
              </p>
            ) : (
              <div className="grid gap-2">
                {upcomingSessions.map((s) => (
                  <Link
                    key={s.id}
                    href={`/mentorships/${s.mentorshipId}?tab=sessions`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">
                        {s.mentorship.teachingSkill.skill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(s.date)}
                        {s.time ? ` • ${s.time}` : ""}
                      </p>
                    </div>
                    <SessionStatusBadge status={s.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Open tasks</CardTitle>
            <CardDescription>
              Work awaiting attention.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {openTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No open tasks across your mentorships.
              </p>
            ) : (
              <div className="grid gap-2">
                {openTasks.map((t) => (
                  <Link
                    key={t.id}
                    href={`/mentorships/${t.mentorshipId}?tab=tasks`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.mentorship.teachingSkill.skill.name}
                      </p>
                    </div>
                    <TaskStatusBadge status={t.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          Discover mentors <ArrowRight className="size-3.5" />
        </Link>
        <Link
          href="/requests"
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          View all requests <ArrowRight className="size-3.5" />
        </Link>
        <Link
          href="/skills"
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          Manage your offerings <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}