import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, MessageSquareWarning } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ModeBadge, PriceText, RequestStatusBadge } from "@/components/labels";
import { formatDate } from "@/lib/format";
import { MentorRequestActions } from "@/components/mentor-request-actions";
import {
  ReviseRequestDialog,
  type RequestFields,
} from "@/components/request-changes-dialog";
import { AgreementForm } from "@/components/agreement-form";
import { AcceptChangesButton } from "@/components/accept-changes-button";

export const metadata = { title: "Mentorship request" };

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const user = await requireUser();
  const { requestId } = await params;

  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    include: {
      learner: { select: { id: true, name: true, location: true } },
      mentor: { select: { id: true, name: true, location: true } },
      teachingSkill: {
        include: { skill: { select: { name: true } } },
      },
      mentorship: { select: { id: true } },
    },
  });
  if (!request) notFound();

  const isMentor = request.mentorId === user.id;
  const isLearner = request.learnerId === user.id;
  if (!isMentor && !isLearner) {
    notFound();
  }

  const other = isMentor ? request.learner : request.mentor;
  const requestFields: RequestFields = {
    goal: request.goal,
    whatToLearn: request.whatToLearn,
    preferredSchedule: request.preferredSchedule,
    deliveryPreference: request.deliveryPreference,
    message: request.message,
  };

  return (
    <div className="mx-auto max-w-3xl grid gap-6">
      <div>
        <Button
          render={<Link href={isMentor ? "/requests" : "/requests/sent"} />}
          variant="ghost"
          size="sm"
          className="-ml-2 text-muted-foreground"
        >
          <ArrowLeft className="size-4" /> Back
        </Button>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">
            {request.teachingSkill.skill.name} mentorship
          </h1>
          <RequestStatusBadge status={request.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {isMentor ? "From" : "To"}{" "}
          <Link
            href={`/users/${other.id}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {other.name}
          </Link>
          {other.location ? ` (${other.location})` : ""} • Requested{" "}
          {formatDate(request.createdAt)}
        </p>
      </div>

      {request.status === "DECLINED" && (
        <Alert variant="destructive">
          <MessageSquareWarning className="size-4" />
          <AlertTitle>Request declined</AlertTitle>
          <AlertDescription>
            {isMentor
              ? "You declined this request."
              : `${request.mentor.name} declined this request.`}
            {request.note && <span className="block mt-1">{request.note}</span>}
          </AlertDescription>
        </Alert>
      )}

      {request.status === "CHANGES_REQUESTED" && isLearner && (
        <Alert>
          <MessageSquareWarning className="size-4" />
          <AlertTitle>Changes requested</AlertTitle>
          <AlertDescription>
            {request.mentor.name} proposed the changes below. Accept them to
            move forward, or revise and resubmit your request.
          </AlertDescription>
        </Alert>
      )}

      {request.status === "CHANGES_REQUESTED" && isMentor && (
        <Alert>
          <MessageSquareWarning className="size-4" />
          <AlertTitle>Waiting for the learner</AlertTitle>
          <AlertDescription>
            You proposed changes to this request. The learner can accept or
            revise it.
          </AlertDescription>
        </Alert>
      )}

      {request.status === "ACCEPTED" && !request.mentorship && (
        <Alert>
          <CheckCircle2 className="size-4" />
          <AlertTitle>Request accepted</AlertTitle>
          <AlertDescription>
            {isLearner
              ? `${request.mentor.name} accepted your request. Agree on the final terms below to start the mentorship.`
              : "You accepted this request. Agree on the final terms below to start the mentorship."}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request details</CardTitle>
          <CardDescription>
            <span className="flex flex-wrap items-center gap-2">
              <PriceText pricingType={request.teachingSkill.pricingType} price={request.teachingSkill.price} />
              <ModeBadge mode={request.teachingSkill.mode} />
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm">
          <div>
            <p className="font-medium">Learning goal</p>
            <p className="mt-0.5 text-muted-foreground">{request.goal}</p>
          </div>
          <div>
            <p className="font-medium">What they want to learn</p>
            <p className="mt-0.5 text-muted-foreground">{request.whatToLearn}</p>
          </div>
          <div>
            <p className="font-medium">Preferred schedule</p>
            <p className="mt-0.5 text-muted-foreground">
              {request.preferredSchedule}
            </p>
          </div>
          <div>
            <p className="font-medium">Delivery preference</p>
            <p className="mt-0.5 text-muted-foreground">
              <ModeBadge mode={request.deliveryPreference} />
            </p>
          </div>
          {request.message && (
            <div>
              <p className="font-medium">Message</p>
              <p className="mt-0.5 text-muted-foreground">{request.message}</p>
            </div>
          )}
          {request.note && request.status === "DECLINED" && (
            <div>
              <p className="font-medium">Reason</p>
              <p className="mt-0.5 text-muted-foreground">{request.note}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        {isMentor && request.status === "PENDING" && (
          <MentorRequestActions requestId={request.id} initial={requestFields} />
        )}

        {isLearner && request.status === "CHANGES_REQUESTED" && (
          <div className="flex flex-wrap items-center gap-2">
            <AcceptChangesButton requestId={request.id} />
            <ReviseRequestDialog requestId={request.id} initial={requestFields} />
          </div>
        )}

        {request.status === "AGREED" && request.mentorship && (
          <Alert>
            <CheckCircle2 className="size-4" />
            <AlertTitle>Mentorship active</AlertTitle>
            <AlertDescription>
              This request has been converted into an active mentorship.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {request.status === "ACCEPTED" && !request.mentorship && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Final agreement</CardTitle>
            <CardDescription>
              Either participant can confirm these terms to activate the
              mentorship.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AgreementForm
              requestId={request.id}
              initial={{
                goal: request.goal,
                schedule: request.preferredSchedule,
                pricingType: request.teachingSkill.pricingType,
                price: request.teachingSkill.price,
                mode: request.teachingSkill.mode,
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}