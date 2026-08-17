"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import { agreementSchema, type AgreementInput } from "@/lib/validations";
import { activateMentorship } from "@/actions/mentorships";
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

export function AgreementForm({
  requestId,
  initial,
}: {
  requestId: string;
  initial: {
    goal: string;
    schedule: string;
    pricingType: "FREE" | "PAID";
    price: number | null;
    mode: "ONLINE" | "PHYSICAL" | "BOTH";
  };
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof agreementSchema>, unknown, AgreementInput>({
    resolver: zodResolver(agreementSchema),
    defaultValues: {
      goal: initial.goal,
      startDate: "",
      schedule: initial.schedule,
      duration: "",
      pricingType: initial.pricingType,
      price: initial.price ?? undefined,
      mode: initial.mode,
      note: "",
    },
  });

  const pricingType = watch("pricingType");

  async function onSubmit(values: AgreementInput) {
    setPending(true);
    const result = await activateMentorship(requestId, values);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Mentorship started");
    router.push(`/mentorships/${result.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Confirm the final terms below. Once activated, a private mentorship
        workspace is created for both of you.
      </p>
      <div className="grid gap-2">
        <Label htmlFor="goal">Learning goal</Label>
        <Textarea id="goal" rows={3} {...register("goal")} />
        {errors.goal && (
          <p className="text-sm text-destructive">{errors.goal.message}</p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="startDate">Start date</Label>
          <Input id="startDate" type="date" {...register("startDate")} />
          {errors.startDate && (
            <p className="text-sm text-destructive">{errors.startDate.message}</p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="schedule">Schedule</Label>
          <Input
            id="schedule"
            placeholder="e.g. Saturdays, 10am – 12pm"
            {...register("schedule")}
          />
          {errors.schedule && (
            <p className="text-sm text-destructive">{errors.schedule.message}</p>
          )}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="duration">Duration</Label>
          <Input
            id="duration"
            placeholder="e.g. 6 weeks"
            {...register("duration")}
          />
          {errors.duration && (
            <p className="text-sm text-destructive">{errors.duration.message}</p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="pricingType">Pricing</Label>
          <Select
            value={watch("pricingType")}
            onValueChange={(v) => setValue("pricingType", v as "FREE" | "PAID")}
          >
            <SelectTrigger id="pricingType" className="w-full">
              <SelectValue placeholder="Free or paid" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="FREE">Free</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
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
          <SelectTrigger id="mode" className="w-full">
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
        <Label htmlFor="note">Additional agreement (optional)</Label>
        <Textarea
          id="note"
          rows={2}
          placeholder="Anything else you both agreed on."
          {...register("note")}
        />
        {errors.note && (
          <p className="text-sm text-destructive">{errors.note.message}</p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Starting mentorship…" : "Activate mentorship"}
      </Button>
    </form>
  );
}