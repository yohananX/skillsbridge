"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarDays, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createTask,
  deleteTask,
  reviewTask,
  submitTask,
  updateTask,
} from "@/actions/tasks";
import {
  taskFeedbackSchema,
  taskSchema,
  taskSubmissionSchema,
  type TaskFeedbackInput,
  type TaskInput,
  type TaskSubmissionInput,
} from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TaskStatusBadge } from "@/components/labels";
import { EmptyState } from "@/components/empty-state";
import { FileInput, type UploadedFile } from "@/components/file-input";
import { formatDate } from "@/lib/format";

type TaskItem = {
  id: string;
  createdAt: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  resourceLink: string | null;
  status: "OPEN" | "SUBMITTED" | "COMPLETED";
  feedback: string | null;
  submission: {
    text: string | null;
    link: string | null;
    filePath: string | null;
    fileName: string | null;
  } | null;
};

export function TasksPanel({
  mentorshipId,
  tasks,
  role,
  active,
}: {
  mentorshipId: string;
  tasks: TaskItem[];
  role: "mentor" | "learner";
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

  const sorted = [...tasks].sort((a, b) =>
    a.createdAt > b.createdAt ? -1 : 1
  );

  return (
    <div className="grid gap-4">
      {active && role === "mentor" && (
        <TaskDialog
          mentorshipId={mentorshipId}
          trigger={
            <Button className="w-fit">
              <Plus className="size-4" /> New task
            </Button>
          }
          onSubmit={async (values) => {
            run(createTask(mentorshipId, values), "Task created");
            return true;
          }}
        />
      )}

      {sorted.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description={
            role === "mentor"
              ? "Create practical work for the learner to submit and get feedback on."
              : "When the mentor assigns tasks, they will appear here."
          }
        />
      ) : (
        <div className="grid gap-3">
          {sorted.map((task) => (
            <div key={task.id} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold">{task.title}</h4>
                    <TaskStatusBadge status={task.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {task.dueDate && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-3" />
                        Due {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.resourceLink && (
                      <a
                        href={task.resourceLink}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                      >
                        <Link2 className="size-3" /> Resource link
                      </a>
                    )}
                  </div>
                </div>
                {active && role === "mentor" && task.status === "OPEN" && (
                  <div className="flex gap-1">
                    <TaskDialog
                      mentorshipId={mentorshipId}
                      initial={{
                        title: task.title,
                        description: task.description ?? "",
                        dueDate: task.dueDate
                          ? task.dueDate.slice(0, 10)
                          : "",
                        resourceLink: task.resourceLink ?? "",
                      }}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Edit task">
                          <Pencil className="size-4" />
                        </Button>
                      }
                      onSubmit={async (values) => {
                        run(updateTask(task.id, values), "Task updated");
                        return true;
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete task"
                      disabled={pending}
                      onClick={() =>
                        run(deleteTask(task.id), "Task removed")
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>

              {task.description && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {task.description}
                </p>
              )}

              {task.submission && (
                <div className="mt-3 rounded-md border bg-muted/40 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Submission
                  </p>
                  {task.submission.text && (
                    <p className="mt-1 whitespace-pre-wrap text-sm">
                      {task.submission.text}
                    </p>
                  )}
                  {task.submission.link && (
                    <a
                      href={task.submission.link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {task.submission.link}
                    </a>
                  )}
                  {task.submission.filePath && (
                    <a
                      href={task.submission.filePath}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {task.submission.fileName ?? "View file"}
                    </a>
                  )}
                </div>
              )}

              {task.status === "COMPLETED" && task.feedback && (
                <div className="mt-3 rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    Mentor feedback
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {task.feedback}
                  </p>
                </div>
              )}

              {active && role === "learner" && task.status !== "COMPLETED" && (
                <SubmissionForm
                  initial={{
                    text: task.submission?.text ?? "",
                    link: task.submission?.link ?? "",
                  }}
                  onSubmit={async (values, file) => {
                    run(submitTask(task.id, values, file), "Submission sent");
                    return true;
                  }}
                />
              )}

              {active && role === "mentor" && task.status === "SUBMITTED" && (
                <ReviewForm
                  onSubmit={async (values) => {
                    run(reviewTask(task.id, values), "Task completed");
                    return true;
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskDialog({
  mentorshipId,
  trigger,
  initial,
  onSubmit,
}: {
  mentorshipId: string;
  trigger: React.ReactElement;
  initial?: {
    title: string;
    description: string;
    dueDate: string;
    resourceLink: string;
  };
  onSubmit: (values: TaskInput) => Promise<boolean>;
}) {
  void mentorshipId;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: initial ?? {
      title: "",
      description: "",
      dueDate: "",
      resourceLink: "",
    },
  });

  async function handleSubmitForm(values: TaskInput) {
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
          <DialogTitle>{initial ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {initial
              ? "Update the task details."
              : "Assign practical work to the learner."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSubmitForm)} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="e.g. Build a to-do app" {...register("title")} />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Instructions for the task"
              {...register("description")}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="dueDate">Due date (optional)</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="resourceLink">Resource link (optional)</Label>
              <Input
                id="resourceLink"
                placeholder="https://…"
                {...register("resourceLink")}
              />
              {errors.resourceLink && (
                <p className="text-sm text-destructive">{errors.resourceLink.message}</p>
              )}
            </div>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : initial ? "Save changes" : "Create task"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubmissionForm({
  initial,
  onSubmit,
}: {
  initial: { text: string; link: string };
  onSubmit: (values: TaskSubmissionInput, file: UploadedFile | null) => Promise<boolean>;
}) {
  const [pending, setPending] = useState(false);
  const [file, setFile] = useState<UploadedFile | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TaskSubmissionInput>({
    resolver: zodResolver(taskSubmissionSchema),
    defaultValues: initial,
  });

  async function handleSubmitForm(values: TaskSubmissionInput) {
    setPending(true);
    await onSubmit(values, file);
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit(handleSubmitForm)} className="mt-3 grid gap-2 rounded-md border bg-muted/30 p-3">
      <Textarea
        rows={2}
        placeholder="Your answer, notes, or explanation…"
        {...register("text")}
      />
      {errors.text && (
        <p className="text-sm text-destructive">{errors.text.message}</p>
      )}
      <Input placeholder="Link — e.g. GitHub repository…" {...register("link")} />
      {errors.link && (
        <p className="text-sm text-destructive">{errors.link.message}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FileInput value={file} onChange={setFile} disabled={pending} />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Submitting…" : initial.text || initial.link ? "Update submission" : "Submit"}
        </Button>
      </div>
    </form>
  );
}

function ReviewForm({
  onSubmit,
}: {
  onSubmit: (values: TaskFeedbackInput) => Promise<boolean>;
}) {
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TaskFeedbackInput>({
    resolver: zodResolver(taskFeedbackSchema),
    defaultValues: { feedback: "" },
  });

  async function handleSubmitForm(values: TaskFeedbackInput) {
    setPending(true);
    await onSubmit(values);
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit(handleSubmitForm)} className="mt-3 grid gap-2 rounded-md border bg-muted/30 p-3">
      <Label htmlFor="feedback">Feedback</Label>
      <Textarea
        id="feedback"
        rows={2}
        placeholder="Review the submission and give feedback…"
        {...register("feedback")}
      />
      {errors.feedback && (
        <p className="text-sm text-destructive">{errors.feedback.message}</p>
      )}
      <Button type="submit" size="sm" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Complete task"}
      </Button>
    </form>
  );
}