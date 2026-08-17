import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, MessageSquareText, Star, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { ModeBadge, PriceText, Stars } from "@/components/labels";
import { formatDate } from "@/lib/format";
import { initials } from "@/lib/format";

export const metadata = { title: "Mentor profile" };

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const currentUser = await requireUser();
  const { userId } = await params;

  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      bio: true,
      location: true,
      teachingSkills: {
        include: {
          skill: true,
        },
        orderBy: { createdAt: "desc" },
      },
      reviewsReceived: {
        include: {
          learner: { select: { name: true } },
          skill: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!profile) notFound();

  const isSelf = profile.id === currentUser.id;
  const allRatings = profile.reviewsReceived.map((r) => r.rating);
  const avgRating =
    allRatings.length > 0
      ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
      : null;

  return (
    <div className="grid gap-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex size-14 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {initials(profile.name)}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  {profile.name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  {profile.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {profile.location}
                    </span>
                  )}
                  {avgRating != null && (
                    <span className="flex items-center gap-1.5">
                      <Stars rating={Math.round(avgRating)} size="size-3.5" />
                      <span className="font-medium text-foreground">
                        {avgRating.toFixed(1)}
                      </span>
                      <span>
                        ({allRatings.length} review
                        {allRatings.length === 1 ? "" : "s"})
                      </span>
                    </span>
                  )}
                </div>
                {profile.bio && (
                  <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>
            {isSelf && (
              <div className="flex gap-2">
                <Button render={<Link href="/account" />} variant="outline" size="sm">
                  Edit profile
                </Button>
                <Button render={<Link href="/skills" />} variant="outline" size="sm">
                  Manage skills
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Skills {isSelf ? "you" : ""} teach</h2>
        {profile.teachingSkills.length === 0 ? (
          <EmptyState
            icon={<Star className="size-8" />}
            title={isSelf ? "You are not teaching any skills yet" : `${profile.name} is not teaching any skills yet`}
            description={
              isSelf
                ? "Add a skill you can teach to become discoverable by learners."
                : "This person is learning on Skill Bridge but not mentoring yet."
            }
            action={
              isSelf && (
                <Button render={<Link href="/skills" />}>Add a skill</Button>
              )
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {profile.teachingSkills.map((offering) => {
              const skillRatings = profile.reviewsReceived
                .filter((r) => r.skill.id === offering.skillId)
                .map((r) => r.rating);
              const skillAvg =
                skillRatings.length > 0
                  ? skillRatings.reduce((a, b) => a + b, 0) / skillRatings.length
                  : null;
              return (
                <Card key={offering.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">
                        {offering.skill.name}
                      </CardTitle>
                      <span className="flex items-center gap-2">
                        <PriceText
                          pricingType={offering.pricingType}
                          price={offering.price}
                        />
                        <ModeBadge mode={offering.mode} />
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {offering.description && (
                      <p className="text-sm text-muted-foreground">
                        {offering.description}
                      </p>
                    )}
                    {offering.availability && (
                      <p className="text-sm">
                        <span className="font-medium">Availability:</span>{" "}
                        {offering.availability}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      {skillAvg != null ? (
                        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Stars rating={Math.round(skillAvg)} size="size-3.5" />
                          {skillAvg.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No reviews yet
                        </span>
                      )}
                      {!isSelf && (
                        <Button
                          size="sm"
                          render={
                            <Link
                              href={`/requests/new?teachingSkillId=${offering.id}`}
                            />
                          }
                        >
                          Request mentorship
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Reviews</h2>
        {profile.reviewsReceived.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText className="size-8" />}
            title="No reviews yet"
            description={
              avgRating == null
                ? "Reviews appear here after learners complete a mentorship."
                : "No written reviews yet."
            }
          />
        ) : (
          <div className="grid gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-lg font-bold text-primary">
                {avgRating?.toFixed(1) ?? "—"}
              </span>
              <div>
                <Stars rating={Math.round(avgRating ?? 0)} />
                <p className="text-sm text-muted-foreground">
                  Based on {allRatings.length} review
                  {allRatings.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <div className="grid gap-3">
              {profile.reviewsReceived.map((review) => (
                <div key={review.id} className="rounded-lg border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[11px] font-semibold">
                        <UserRound className="size-3.5" />
                      </span>
                      <span className="text-sm font-medium">
                        {review.learner.name}
                      </span>
                      <Stars rating={review.rating} size="size-3.5" />
                    </div>
                    <span className="flex items-center gap-2">
                      <Badge variant="outline">{review.skill.name}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </span>
                    </span>
                  </div>
                  {review.text && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {review.text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}