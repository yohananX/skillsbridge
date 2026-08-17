import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ModeBadge, PriceText } from "@/components/labels";
import { RequestForm } from "@/components/request-form";

export const metadata = { title: "Request mentorship" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const teachingSkillId =
    typeof params.teachingSkillId === "string" ? params.teachingSkillId : "";

  if (!teachingSkillId) notFound();

  const teachingSkill = await prisma.teachingSkill.findUnique({
    where: { id: teachingSkillId },
    include: {
      skill: true,
      user: { select: { id: true, name: true, location: true } },
    },
  });
  if (!teachingSkill) notFound();
  if (teachingSkill.userId === user.id) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Request mentorship</CardTitle>
          <CardDescription>
            You are requesting{" "}
            <span className="font-medium text-foreground">
              {teachingSkill.skill.name}
            </span>{" "}
            mentorship from{" "}
            <span className="font-medium text-foreground">
              {teachingSkill.user.name}
            </span>
            {teachingSkill.user.location
              ? ` (${teachingSkill.user.location})`
              : ""}
            .
          </CardDescription>
          <div className="flex flex-wrap items-center gap-2">
            <PriceText pricingType={teachingSkill.pricingType} price={teachingSkill.price} />
            <ModeBadge mode={teachingSkill.mode} />
            {teachingSkill.availability && (
              <span className="text-sm text-muted-foreground">
                {teachingSkill.availability}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <RequestForm teachingSkillId={teachingSkill.id} />
        </CardContent>
      </Card>
    </div>
  );
}