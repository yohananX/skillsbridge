"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptRequest, declineRequest } from "@/actions/requests";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RequestChangesDialog, type RequestFields } from "@/components/request-changes-dialog";

export function MentorRequestActions({
  requestId,
  initial,
}: {
  requestId: string;
  initial: RequestFields;
}) {
  const router = useRouter();
  const [accepting, setAccepting] = useState(false);

  async function handleAccept() {
    setAccepting(true);
    const result = await acceptRequest(requestId);
    setAccepting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Request accepted");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={handleAccept} disabled={accepting}>
        {accepting ? "Accepting…" : "Accept request"}
      </Button>
      <RequestChangesDialog requestId={requestId} initial={initial} />
      <DeclineDialog requestId={requestId} />
    </div>
  );
}

export function DeclineDialog({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");

  async function handleDecline() {
    setPending(true);
    const result = await declineRequest(requestId, reason.trim() || undefined);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Request declined");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="destructive" disabled={pending}>
            Decline
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Decline this request?</DialogTitle>
          <DialogDescription>
            The learner will be notified. You can include a short reason.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="decline-reason">Reason (optional)</Label>
            <Input
              id="decline-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. I don't have capacity right now"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDecline} disabled={pending}>
              {pending ? "Declining…" : "Decline request"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}