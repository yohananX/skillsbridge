"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { completeMentorship } from "@/actions/mentorships";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function CompleteMentorshipButton({
  mentorshipId,
}: {
  mentorshipId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleComplete() {
    setPending(true);
    const result = await completeMentorship(mentorshipId);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Mentorship completed");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline">
            {pending ? "Completing…" : "Complete mentorship"}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Complete this mentorship?</DialogTitle>
          <DialogDescription>
            The workspace becomes read-only and the learner can then leave a
            review. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={handleComplete} disabled={pending}>
            {pending ? "Completing…" : "Complete mentorship"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}