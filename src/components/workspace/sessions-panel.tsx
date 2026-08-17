"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarDays, Clock, MapPin, Pencil, Plus, Trash2, Video } from "lucide-react";
import { createSession, deleteSession, setSessionStatus, updateSession } from "@/actions/sessions";
import { sessionSchema, type SessionInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ModeBadge, SessionStatusBadge } from "@/components/labels";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatTime } from "@/lib/format";

type SessionItem = {
  id: string;
  date: string;
  time: string | null;
  mode: "ONLINE" | "PHYSICAL" | "BOTH";
  meetingLink: string | null;
  location: string | null;
  status: "UPCOMING" | "COMPLETED" | "CANCELLED";
};

export function SessionsPanel({
  mentorshipId,
  sessions,
  active,
}: {
  mentorshipId: string;
  sessions: SessionItem[];
  active: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: Promise<{ ok: boolean; error?: string }>, success: string) {
    startTransition(async () => {
      const result = await action;
      if (!result.ok) {
        toast.error(result.error ?? "Something went wrong");
        return;
      }
      toast.success(success);
      router.refresh();
    });
  }

  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <div className="grid gap-4">
      {active && (
        <SessionDialog
          trigger={
            <Button className="w-fit">
              <Plus className="size-4" /> Schedule a session
            </Button>
          }
          onSubmit={async (values) => {
            run(createSession(mentorshipId, values), "Session scheduled");
            return true;
          }}
        />
      )}

      {sorted.length === 0 ? (
        <EmptyState
          title="No sessions scheduled"
          description="Schedule calls or meetings to keep the mentorship moving."
        />
      ) : (
        <div className="grid gap-3">
          {sorted.map((session) => (
            <div key={session.id} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-semibold">
                    Mentorship session
                    {session.mode && <ModeBadge mode={session.mode} className="ml-2" />}
                  </h4>
                  <SessionStatusBadge status={session.status} />
                </div>
                {active && session.status === "UPCOMING" && (
                  <div className="flex gap-1">
                    <SessionDialog
                      initial={{
                        date: session.date.slice(0, 10),
                        time: session.time ?? "",
                        mode: session.mode,
                        meetingLink: session.meetingLink ?? "",
                        location: session.location ?? "",
                      }}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Edit session">
                          <Pencil className="size-4" />
                        </Button>
                      }
                      onSubmit={async (values) => {
                        run(updateSession(session.id, values), "Session updated");
                        return true;
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete session"
                      disabled={pending}
                      onClick={() =>
                        run(deleteSession(session.id), "Session removed")
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CalendarDays className="size-3" /> {formatDate(session.date)}
                </span>
                {session.time && (
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" /> {formatTime(session.time)}
                  </span>
                )}
                {session.meetingLink && (
                  <a
                    href={session.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                  >
                    <Video className="size-3" /> Join link
                  </a>
                )}
                {session.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" /> {session.location}
                  </span>
                )}
              </div>
              {active && session.status === "UPCOMING" && (
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      run(setSessionStatus(session.id, "COMPLETED"), "Session marked complete")
                    }
                  >
                    Mark as completed
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      run(setSessionStatus(session.id, "CANCELLED"), "Session cancelled")
                    }
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionDialog({
  trigger,
  initial,
  onSubmit,
}: {
  trigger: React.ReactElement;
  initial?: {
    date: string;
    time: string;
    mode: "ONLINE" | "PHYSICAL" | "BOTH";
    meetingLink: string;
    location: string;
  };
  onSubmit: (values: SessionInput) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SessionInput>({
    resolver: zodResolver(sessionSchema),
    defaultValues: initial ?? {
      date: "",
      time: "",
      mode: "ONLINE",
      meetingLink: "",
      location: "",
    },
  });

  async function handleSubmitForm(values: SessionInput) {
    setPending(true);
    await onSubmit(values);
    setPending(false);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit session" : "Schedule a session"}</DialogTitle>
          <DialogDescription>
            Sessions are shared with your mentorship partner.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSubmitForm)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date && (
                <p className="text-sm text-destructive">{errors.date.message}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="time">Time (optional)</Label>
              <Input id="time" type="time" {...register("time")} />
              {errors.time && (
                <p className="text-sm text-destructive">{errors.time.message}</p>
              )}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="mode">Mode</Label>
            <Select
              value={watch("mode")}
              onValueChange={(v) => setValue("mode", v as "ONLINE" | "PHYSICAL" | "BOTH")}
            >
              <SelectTrigger id="mode" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ONLINE">Online</SelectItem>
                <SelectItem value="PHYSICAL">Physical</SelectItem>
                <SelectItem value="BOTH">Online + Physical</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="meetingLink">Meeting link (optional)</Label>
              <Input id="meetingLink" placeholder="https://meet…" {...register("meetingLink")} />
              {errors.meetingLink && (
                <p className="text-sm text-destructive">{errors.meetingLink.message}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="location">Location (optional)</Label>
              <Input id="location" placeholder="e.g. Yaba, Lagos" {...register("location")} />
            </div>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : initial ? "Save changes" : "Schedule session"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}