"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import {
  teachingSkillSchema,
  type TeachingSkillInput,
} from "@/lib/validations";
import { createSkill, createTeachingSkill, updateTeachingSkill } from "@/actions/skills";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkillCombobox, type SkillOption } from "@/components/skill-combobox";

export function TeachingSkillForm({
  skills,
  initial,
  onDone,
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
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [skillId, setSkillId] = useState(initial?.skillId ?? "");
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof teachingSkillSchema>, unknown, TeachingSkillInput>({
    resolver: zodResolver(teachingSkillSchema),
    defaultValues: {
      description: initial?.description ?? "",
      pricingType: initial?.pricingType ?? "FREE",
      price: initial?.price ?? undefined,
      mode: initial?.mode ?? "ONLINE",
      availability: initial?.availability ?? "",
    },
  });

  const pricingType = watch("pricingType");

  async function onSubmit(values: TeachingSkillInput) {
    if (!skillId) {
      toast.error("Choose a skill");
      return;
    }
    setPending(true);
    const result = initial
      ? await updateTeachingSkill(initial.id, values)
      : await createTeachingSkill({ ...values, skillId });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(initial ? "Offering updated" : "Skill added to your profile");
    router.refresh();
    onDone?.();
  }

  async function handleCreateSkill(name: string) {
    const result = await createSkill({ name });
    if (!result.ok) {
      toast.error(result.error);
      return result;
    }
    return result;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="grid gap-2">
        <Label>Skill</Label>
        <SkillCombobox
          skills={skills}
          value={skillId}
          onChange={setSkillId}
          onCreate={handleCreateSkill}
          disabled={!!initial}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="What do you teach within this skill? e.g. Beginner-friendly React mentorship covering components, state and APIs."
          rows={3}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pricingType">Pricing</Label>
        <Select
          value={watch("pricingType")}
          onValueChange={(v) => setValue("pricingType", v as "FREE" | "PAID")}
        >
          <SelectTrigger id="pricingType">
            <SelectValue placeholder="Free or paid" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="FREE">Free</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
          </SelectContent>
        </Select>
        {errors.pricingType && (
          <p className="text-sm text-destructive">{errors.pricingType.message}</p>
        )}
      </div>
      {pricingType === "PAID" && (
        <div className="grid gap-2">
          <Label htmlFor="price">Price (₦)</Label>
          <Input
            id="price"
            type="number"
            min={0}
            step={1000}
            placeholder="e.g. 30000"
            {...register("price")}
          />
          {errors.price && (
            <p className="text-sm text-destructive">{errors.price.message}</p>
          )}
        </div>
      )}
      <div className="grid gap-2">
        <Label htmlFor="mode">Delivery mode</Label>
        <Select
          value={watch("mode")}
          onValueChange={(v) => setValue("mode", v as "ONLINE" | "PHYSICAL" | "BOTH")}
        >
          <SelectTrigger id="mode">
            <SelectValue placeholder="Choose a mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ONLINE">Online</SelectItem>
            <SelectItem value="PHYSICAL">Physical</SelectItem>
            <SelectItem value="BOTH">Online + Physical</SelectItem>
          </SelectContent>
        </Select>
        {errors.mode && (
          <p className="text-sm text-destructive">{errors.mode.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="availability">Availability</Label>
        <Input
          id="availability"
          placeholder="e.g. Saturdays, 10am – 2pm"
          {...register("availability")}
        />
        {errors.availability && (
          <p className="text-sm text-destructive">{errors.availability.message}</p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending
          ? "Saving…"
          : initial
            ? "Save changes"
            : "Add skill to profile"}
      </Button>
    </form>
  );
}