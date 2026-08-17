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
import { requestChanges, resubmitRequest } from "@/actions/requests";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type RequestFields = {
  goal: string;
  whatToLearn: string;
  preferredSchedule: string;
  deliveryPreference: "ONLINE" | "PHYSICAL" | "BOTH";
  message: string | null;
};

export function RequestChangesDialog({
  requestId,
  initial,
}: {
  requestId: string;
  initial: RequestFields;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  function handleDone(result: { ok: boolean; error?: string }, successMsg: string) {
    setPending(false);
    if (!result.ok) {
      toast.error(result.error ?? "Something went wrong");
      return;
    }
    toast.success(successMsg);
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline">Request changes</Button>} />
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Propose changes</DialogTitle>
          <DialogDescription>
            Adjust the request details and send the proposal back to the
            learner.
          </DialogDescription>
        </DialogHeader>
        <RequestFieldsForm
          initial={initial}
          submitLabel={pending ? "Sending…" : "Send proposal"}
          onSubmit={async (values) => {
            setPending(true);
            const result = await requestChanges(requestId, values);
            handleDone(result, "Proposal sent to the learner");
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ReviseRequestDialog({
  requestId,
  initial,
}: {
  requestId: string;
  initial: RequestFields;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline">Revise & resubmit</Button>} />
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Revise your request</DialogTitle>
          <DialogDescription>
            Update the details and send it back to the mentor for another look.
          </DialogDescription>
        </DialogHeader>
        <RequestFieldsForm
          initial={initial}
          submitLabel={pending ? "Sending…" : "Send revised request"}
          onSubmit={async (values) => {
            setPending(true);
            const result = await resubmitRequest(requestId, values);
            setPending(false);
            if (!result.ok) {
              toast.error(result.error ?? "Something went wrong");
              return;
            }
            toast.success("Revised request sent");
            setOpen(false);
            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function RequestFieldsForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: RequestFields;
  submitLabel: string;
  onSubmit: (values: MentorshipRequestInput) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MentorshipRequestInput>({
    resolver: zodResolver(mentorshipRequestSchema),
    defaultValues: {
      teachingSkillId: "",
      goal: initial.goal,
      whatToLearn: initial.whatToLearn,
      preferredSchedule: initial.preferredSchedule,
      deliveryPreference: initial.deliveryPreference,
      message: initial.message ?? "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="goal">Learning goal</Label>
        <Textarea id="goal" rows={3} {...register("goal")} />
        {errors.goal && (
          <p className="text-sm text-destructive">{errors.goal.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="whatToLearn">What do you want to learn?</Label>
        <Textarea id="whatToLearn" rows={3} {...register("whatToLearn")} />
        {errors.whatToLearn && (
          <p className="text-sm text-destructive">{errors.whatToLearn.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="preferredSchedule">Preferred schedule</Label>
        <Input id="preferredSchedule" {...register("preferredSchedule")} />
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
        <Textarea id="message" rows={2} {...register("message")} />
        {errors.message && (
          <p className="text-sm text-destructive">{errors.message.message}</p>
        )}
      </div>
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}