"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptChanges } from "@/actions/requests";
import { Button } from "@/components/ui/button";

export function AcceptChangesButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleAccept() {
    setPending(true);
    const result = await acceptChanges(requestId);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Changes accepted");
    router.refresh();
  }

  return (
    <Button onClick={handleAccept} disabled={pending}>
      {pending ? "Accepting…" : "Accept changes"}
    </Button>
  );
}