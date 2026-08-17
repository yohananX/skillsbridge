"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TeachingSkillForm } from "@/components/teaching-skill-form";
import type { SkillOption } from "@/components/skill-combobox";

export function TeachingSkillDialog({
  skills,
  initial,
  trigger,
}: {
  skills: SkillOption[];
  initial?: {
    id: string;
    skillId: string;
    description: string | null;
    pricingType: "FREE" | "PAID";
    price: number | null;
    mode: "ONLINE" | "PHYSICAL" | "BOTH";
    availability: string | null;
  };
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit offering" : "Add a skill"}</DialogTitle>
          <DialogDescription>
            {initial
              ? "Update what you offer for this skill."
              : "Describe how you mentor learners in this skill."}
          </DialogDescription>
        </DialogHeader>
        <TeachingSkillForm
          skills={skills}
          initial={initial}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}