import { Plus, Pencil, BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ModeBadge, PriceText } from "@/components/labels";
import { TeachingSkillDialog } from "@/components/teaching-skill-dialog";
import { DeleteOfferingButton } from "@/components/delete-offering-button";
import Link from "next/link";

export const metadata = { title: "My teaching skills" };

export default async function SkillsPage() {
  const user = await requireUser();
  const [offerings, skills] = await Promise.all([
    prisma.teachingSkill.findMany({
      where: { userId: user.id },
      include: { skill: true, mentorships: { select: { id: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.skill.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Skills I can teach</h1>
          <p className="text-sm text-muted-foreground">
            Adding at least one skill makes you discoverable by learners.
          </p>
        </div>
        <TeachingSkillDialog
          skills={skills.map((s) => ({ id: s.id, name: s.name }))}
          trigger={
            <Button>
              <Plus className="size-4" /> Add a skill
            </Button>
          }
        />
      </div>

      {offerings.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-8" />}
          title="You are not teaching any skills yet"
          description="Add a skill you can teach to appear in mentor discovery. You can still learn from other mentors without adding any."
          action={
            <TeachingSkillDialog
              skills={skills.map((s) => ({ id: s.id, name: s.name }))}
              trigger={<Button>Add your first skill</Button>}
            />
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offerings.map((offering) => (
            <Card key={offering.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{offering.skill.name}</CardTitle>
                    <CardDescription className="mt-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <PriceText pricingType={offering.pricingType} price={offering.price} />
                        <ModeBadge mode={offering.mode} />
                      </span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <TeachingSkillDialog
                      skills={skills.map((s) => ({ id: s.id, name: s.name }))}
                      initial={{
                        id: offering.id,
                        skillId: offering.skillId,
                        description: offering.description,
                        pricingType: offering.pricingType,
                        price: offering.price,
                        mode: offering.mode,
                        availability: offering.availability,
                      }}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Edit">
                          <Pencil className="size-4" />
                        </Button>
                      }
                    />
                    <DeleteOfferingButton
                      offeringId={offering.id}
                      disabled={offering.mentorships.length > 0}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm">
                {offering.description && (
                  <p className="text-muted-foreground">{offering.description}</p>
                )}
                {offering.availability && (
                  <p>
                    <span className="font-medium">Availability:</span>{" "}
                    {offering.availability}
                  </p>
                )}
                <p>
                  <Link
                    href={`/users/${user.id}`}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    View public profile
                  </Link>
                  {offering.mentorships.length > 0 && (
                    <span className="ml-3 text-xs text-muted-foreground">
                      Used in {offering.mentorships.length} mentorship
                      {offering.mentorships.length === 1 ? "" : "s"}
                    </span>
                  )}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}