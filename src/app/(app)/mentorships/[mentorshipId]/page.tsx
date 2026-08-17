import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MentorshipStatusBadge,
  ModeBadge,
  PriceText,
  Stars,
} from "@/components/labels";
import { formatDate } from "@/lib/format";
import { PlanManager } from "@/components/workspace/plan-manager";
import { TasksPanel } from "@/components/workspace/tasks-panel";
import { MessageThread } from "@/components/workspace/message-thread";
import { SessionsPanel } from "@/components/workspace/sessions-panel";
import { ReviewPanel } from "@/components/workspace/review-panel";
import { CompleteMentorshipButton } from "@/components/workspace/complete-mentorship-button";

export const metadata = { title: "Mentorship workspace" };

type Tab = "overview" | "plan" | "tasks" | "messages" | "sessions" | "review";

export default async function MentorshipWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ mentorshipId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { mentorshipId } = await params;
  const { tab } = await searchParams;

  const mentorship = await prisma.mentorship.findUnique({
    where: { id: mentorshipId },
    include: {
      mentor: { select: { id: true, name: true, location: true } },
      learner: { select: { id: true, name: true, location: true } },
      teachingSkill: { include: { skill: { select: { name: true } } } },
      review: true,
      planItems: { orderBy: { position: "asc" } },
      tasks: {
        orderBy: { createdAt: "desc" },
        include: { submission: true },
      },
      sessions: { orderBy: { date: "asc" } },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 100,
      },
    },
  });
  if (!mentorship) notFound();

  const isMentor = mentorship.mentorId === user.id;
  const isLearner = mentorship.learnerId === user.id;
  if (!isMentor && !isLearner) {
    notFound();
  }

  const role = isMentor ? "mentor" : "learner";
  const other = isMentor ? mentorship.learner : mentorship.mentor;
  const active = mentorship.status === "ACTIVE";

  const planItems = mentorship.planItems.map((item) => ({
    id: item.id,
    title: item.title,
    position: item.position,
    status: item.status,
  }));
  const completedPlan = planItems.filter((i) => i.status === "COMPLETED").length;
  const planProgress =
    planItems.length > 0 ? Math.round((completedPlan / planItems.length) * 100) : 0;

  const tasks = mentorship.tasks.map((task) => ({
    id: task.id,
    createdAt: task.createdAt.toISOString(),
    title: task.title,
    description: task.description,
    dueDate: task.dueDate?.toISOString() ?? null,
    resourceLink: task.resourceLink,
    status: task.status,
    feedback: task.feedback,
    submission: task.submission
      ? {
          text: task.submission.text,
          link: task.submission.link,
          filePath: task.submission.filePath,
          fileName: task.submission.fileName,
        }
      : null,
  }));

  const sessions = mentorship.sessions.map((session) => ({
    id: session.id,
    date: session.date.toISOString(),
    time: session.time,
    mode: session.mode,
    meetingLink: session.meetingLink,
    location: session.location,
    status: session.status,
  }));

  const messages = mentorship.messages.map((message) => ({
    id: message.id,
    content: message.content,
    filePath: message.filePath,
    fileName: message.fileName,
    senderId: message.senderId,
    createdAt: message.createdAt.toISOString(),
  }));

  const upcomingSessions = sessions.filter(
    (s) => s.status === "UPCOMING"
  ).slice(0, 3);
  const pendingTasks = tasks.filter((t) => t.status !== "COMPLETED").slice(0, 3);

  const validTabs: Tab[] = ["overview", "plan", "tasks", "messages", "sessions"];
  if (mentorship.status === "COMPLETED") validTabs.push("review");
  const currentTab: Tab = validTabs.includes(tab as Tab)
    ? (tab as Tab)
    : "overview";

  return (
    <div className="mx-auto max-w-4xl grid gap-6">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">
            {mentorship.teachingSkill.skill.name}
          </h1>
          <MentorshipStatusBadge status={mentorship.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {role === "mentor" ? "Mentoring" : "Learning with"}{" "}
          <Link
            href={`/users/${other.id}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {other.name}
          </Link>
          {other.location ? ` (${other.location})` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <PriceText
            pricingType={mentorship.pricingType}
            price={mentorship.price}
          />
          <ModeBadge mode={mentorship.mode} />
          {mentorship.startDate && (
            <span className="text-sm text-muted-foreground">
              Started {formatDate(mentorship.startDate)}
            </span>
          )}
          {mentorship.duration && (
            <span className="text-sm text-muted-foreground">
              • {mentorship.duration}
            </span>
          )}
          {mentorship.schedule && (
            <span className="text-sm text-muted-foreground">
              • {mentorship.schedule}
            </span>
          )}
        </div>
        {planItems.length > 0 && (
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Plan progress — {completedPlan} of {planItems.length} items
              </span>
              <span>{planProgress}%</span>
            </div>
            <Progress value={planProgress} />
          </div>
        )}
      </div>

      <Tabs defaultValue={currentTab} className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="plan">Learning plan</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          {mentorship.status === "COMPLETED" && (
            <TabsTrigger value="review">Review</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="overview" className="mt-4 grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Agreement</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <div>
                <p className="font-medium">Learning goal</p>
                <p className="mt-0.5 text-muted-foreground">{mentorship.goal}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {mentorship.startDate && (
                  <div>
                    <p className="font-medium">Start date</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatDate(mentorship.startDate)}
                    </p>
                  </div>
                )}
                {mentorship.duration && (
                  <div>
                    <p className="font-medium">Duration</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {mentorship.duration}
                    </p>
                  </div>
                )}
                {mentorship.schedule && (
                  <div>
                    <p className="font-medium">Schedule</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {mentorship.schedule}
                    </p>
                  </div>
                )}
                <div>
                  <p className="font-medium">Pricing</p>
                  <p className="mt-0.5 text-muted-foreground">
                    <PriceText
                      pricingType={mentorship.pricingType}
                      price={mentorship.price}
                    />
                  </p>
                </div>
              </div>
              {mentorship.note && (
                <div>
                  <p className="font-medium">Additional agreement</p>
                  <p className="mt-0.5 whitespace-pre-wrap text-muted-foreground">
                    {mentorship.note}
                  </p>
                </div>
              )}
              {active && <CompleteMentorshipButton mentorshipId={mentorship.id} />}
              {mentorship.status === "COMPLETED" && (
                <p className="text-sm text-muted-foreground">
                  Completed{" "}
                  {mentorship.completedAt
                    ? formatDate(mentorship.completedAt)
                    : ""}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Upcoming sessions</CardTitle>
              <CardDescription>
                {upcomingSessions.length === 0
                  ? "Nothing scheduled yet."
                  : "See the Sessions tab to manage these."}
              </CardDescription>
            </CardHeader>
            {upcomingSessions.length > 0 && (
              <CardContent className="grid gap-2">
                {upcomingSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm"
                  >
                    <span className="font-medium">{formatDate(session.date)}</span>
                    <span className="text-muted-foreground">
                      {session.time ?? "Time TBA"} •{" "}
                      <ModeBadge mode={session.mode} />
                    </span>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent tasks</CardTitle>
              <CardDescription>
                {pendingTasks.length === 0
                  ? "All caught up — no open tasks."
                  : "See the Tasks tab for details."}
              </CardDescription>
            </CardHeader>
            {pendingTasks.length > 0 && (
              <CardContent className="grid gap-2">
                {pendingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm"
                  >
                    <span className="font-medium">{task.title}</span>
                    <span className="text-muted-foreground">
                      {task.status === "OPEN"
                        ? "Open"
                        : "Submitted — awaiting review"}
                    </span>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="plan" className="mt-4">
          <PlanManager
            mentorshipId={mentorship.id}
            items={planItems}
            role={role}
            active={active}
          />
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <TasksPanel
            mentorshipId={mentorship.id}
            tasks={tasks}
            role={role}
            active={active}
          />
        </TabsContent>

        <TabsContent value="messages" className="mt-4">
          <MessageThread
            mentorshipId={mentorship.id}
            currentUserId={user.id}
            initialMessages={messages}
          />
        </TabsContent>

        <TabsContent value="sessions" className="mt-4">
          <SessionsPanel
            mentorshipId={mentorship.id}
            sessions={sessions}
            active={active}
          />
        </TabsContent>

        {mentorship.status === "COMPLETED" && (
          <TabsContent value="review" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {mentorship.review ? "Your review" : "Leave a review"}
                </CardTitle>
                {mentorship.review && (
                  <CardDescription>
                    <Stars rating={mentorship.review.rating} />
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <ReviewPanel
                  mentorshipId={mentorship.id}
                  role={role}
                  completed={mentorship.status === "COMPLETED"}
                  existing={
                    mentorship.review
                      ? {
                          rating: mentorship.review.rating,
                          text: mentorship.review.text,
                          createdAt: formatDate(mentorship.review.createdAt),
                        }
                      : null
                  }
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}