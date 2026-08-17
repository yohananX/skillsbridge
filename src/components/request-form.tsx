"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  mentorshipRequestSchema,
  type MentorshipRequestInput,
} from "@/lib/validations";
import { createRequest } from "@/actions/requests";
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

export function RequestForm({ teachingSkillId }: { teachingSkillId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MentorshipRequestInput>({
    resolver: zodResolver(mentorshipRequestSchema),
    defaultValues: {
      teachingSkillId,
      goal: "",
      whatToLearn: "",
      preferredSchedule: "",
      deliveryPreference: "ONLINE",
      message: "",
    },
  });

  async function onSubmit(values: MentorshipRequestInput) {
    setPending(true);
    const result = await createRequest(values);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Mentorship request sent");
    router.push("/requests/sent");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="goal">Learning goal</Label>
        <Textarea
          id="goal"
          rows={3}
          placeholder="e.g. I want to learn how to build and deploy a complete React application."
          {...register("goal")}
        />
        {errors.goal && (
          <p className="text-sm text-destructive">{errors.goal.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="whatToLearn">What do you want to learn?</Label>
        <Textarea
          id="whatToLearn"
          rows={3}
          placeholder="e.g. Components, state management, API integration and deployment."
          {...register("whatToLearn")}
        />
        {errors.whatToLearn && (
          <p className="text-sm text-destructive">
            {errors.whatToLearn.message}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="preferredSchedule">Preferred schedule</Label>
        <Input
          id="preferredSchedule"
          placeholder="e.g. Saturday mornings, 10am – 12pm"
          {...register("preferredSchedule")}
        />
        {errors.preferredSchedule && (
          <p className="text-sm text-destructive">
            {errors.preferredSchedule.message}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="deliveryPreference">Delivery preference</Label>
        <Select
          value={watch("deliveryPreference")}
          onValueChange={(v) =>
            setValue("deliveryPreference", v as "ONLINE" | "PHYSICAL" | "BOTH")
          }
        >
          <SelectTrigger id="deliveryPreference" className="w-full">
            <SelectValue placeholder="Choose a mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ONLINE">Online</SelectItem>
            <SelectItem value="PHYSICAL">Physical</SelectItem>
            <SelectItem value="BOTH">Online + Physical</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="message">Message (optional)</Label>
        <Textarea
          id="message"
          rows={2}
          placeholder="Anything else you want the mentor to know."
          {...register("message")}
        />
        {errors.message && (
          <p className="text-sm text-destructive">{errors.message.message}</p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send mentorship request"}
      </Button>
    </form>
  );
}