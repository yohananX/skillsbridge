import { SearchX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import type { Prisma } from "@/generated/prisma/client";
import { EmptyState } from "@/components/empty-state";
import { ModeBadge, PriceText, Stars } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";

export const metadata = { title: "Discover mentors" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const location = typeof params.location === "string" ? params.location.trim() : "";
  const mode = typeof params.mode === "string" ? params.mode : "";
  const price = typeof params.price === "string" ? params.price : "";

  const userWhere: Prisma.UserWhereInput = { id: { not: user.id } };
  if (location) {
    userWhere.location = { contains: location };
  }
  const where: Prisma.TeachingSkillWhereInput = { user: userWhere };
  if (q) {
    where.skill = { name: { contains: q } };
  }
  if (mode === "ONLINE") {
    where.mode = { in: ["ONLINE", "BOTH"] };
  } else if (mode === "PHYSICAL") {
    where.mode = { in: ["PHYSICAL", "BOTH"] };
  }
  if (price === "FREE") {
    where.pricingType = "FREE";
  } else if (price === "PAID") {
    where.pricingType = "PAID";
  }

  const offerings = await prisma.teachingSkill.findMany({
    where,
    include: {
      skill: true,
      user: {
        select: {
          id: true,
          name: true,
          location: true,
          bio: true,
          reviewsReceived: { select: { rating: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Discover mentors</h1>
        <p className="text-sm text-muted-foreground">
          Find someone who can teach the skill you want to learn.
        </p>
      </div>

      <form method="get" className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-[1fr_1fr_auto_auto_auto]">
        <Input name="q" defaultValue={q} placeholder="Skill — e.g. React, Laravel…" />
        <Input name="location" defaultValue={location} placeholder="Location" />
        <Select name="mode" defaultValue={mode}>
          <SelectTrigger className="w-full md:w-36">
            <SelectValue placeholder="Any mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Any mode</SelectItem>
            <SelectItem value="ONLINE">Online</SelectItem>
            <SelectItem value="PHYSICAL">Physical</SelectItem>
          </SelectContent>
        </Select>
        <Select name="price" defaultValue={price}>
          <SelectTrigger className="w-full md:w-32">
            <SelectValue placeholder="Any price" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Any price</SelectItem>
            <SelectItem value="FREE">Free</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit">Search</Button>
      </form>

      {offerings.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-8" />}
          title="No mentors found"
          description={
            q || location || mode || price
              ? "Try widening your search — remove a filter or search a different skill."
              : "No one is teaching anything yet. Check back soon."
          }
          action={
            (q || location || mode || price) && (
              <Button render={<Link href="/discover" />} variant="outline">
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offerings.map((offering) => {
            const ratings = offering.user.reviewsReceived;
            const avg =
              ratings.length > 0
                ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length
                : null;
            return (
              <div key={offering.id} className="rounded-lg border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/users/${offering.userId}`}
                      className="text-base font-semibold hover:underline"
                    >
                      {offering.user.name}
                    </Link>
                    {offering.user.location && (
                      <p className="text-sm text-muted-foreground">
                        {offering.user.location}
                      </p>
                    )}
                  </div>
                  {avg != null && (
                    <div className="flex items-center gap-1.5">
                      <Stars rating={Math.round(avg)} size="size-3.5" />
                      <span className="text-xs text-muted-foreground">
                        {avg.toFixed(1)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {offering.skill.name}
                  </span>
                  <span className="flex items-center gap-2">
                    <PriceText
                      pricingType={offering.pricingType}
                      price={offering.price}
                      className="text-sm"
                    />
                    <ModeBadge mode={offering.mode} />
                  </span>
                </div>
                {offering.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {offering.description}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between gap-2">
                  {offering.availability ? (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium">Availability:</span>{" "}
                      {offering.availability}
                    </p>
                  ) : (
                    <span />
                  )}
                  <Button
                    size="sm"
                    render={<Link href={`/users/${offering.userId}`} />}
                  >
                    View profile
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {offerings.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Showing {offerings.length} offering{offerings.length === 1 ? "" : "s"}.
        </p>
      )}
    </div>
  );
}