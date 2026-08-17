"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createPlanItem,
  deletePlanItem,
  movePlanItem,
  setPlanItemStatus,
  updatePlanItem,
} from "@/actions/plan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlanStatusBadge } from "@/components/labels";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";

type PlanItem = {
  id: string;
  title: string;
  position: number;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
};

export function PlanManager({
  mentorshipId,
  items,
  role,
  active,
}: {
  mentorshipId: string;
  items: PlanItem[];
  role: "mentor" | "learner";
  active: boolean;
}) {
  const router = useRouter();
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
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

  function handleAdd() {
    if (!newTitle.trim()) return;
    run(createPlanItem(mentorshipId, { title: newTitle.trim() }), "Item added");
    setNewTitle("");
  }

  const sorted = [...items].sort((a, b) => a.position - b.position);

  return (
    <div className="grid gap-3">
      {sorted.length === 0 ? (
        <EmptyState
          title="No learning plan yet"
          description={
            role === "mentor"
              ? "Create a simple roadmap of what the learner will work through."
              : "The mentor hasn't created a learning plan yet."
          }
        />
      ) : (
        <ol className="grid gap-2">
          {sorted.map((item, index) => (
            <li
              key={item.id}
              className={cn(
                "flex items-start gap-3 rounded-lg border bg-card p-3",
                item.status === "COMPLETED" && "opacity-80"
              )}
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                {item.status === "COMPLETED" ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 flex-1">
                {editingId === item.id ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editingTitle.trim()) return;
                      run(
                        updatePlanItem(item.id, { title: editingTitle.trim() }),
                        "Item updated"
                      );
                      setEditingId(null);
                    }}
                  >
                    <Input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                    />
                    <Button type="submit" size="sm" disabled={pending}>
                      Save
                    </Button>
                  </form>
                ) : (
                  <p className={cn("font-medium", item.status === "COMPLETED" && "line-through")}>
                    {item.title}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <PlanStatusBadge status={item.status} />
                  {active &&
                    (role === "mentor" ? (
                      <>
                        <StatusSelect
                          status={item.status}
                          onStatus={(status) =>
                            run(
                              setPlanItemStatus(item.id, status),
                              "Status updated"
                            )
                          }
                          pending={pending}
                        />
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Edit"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingTitle(item.title);
                          }}
                        >
                          <Pencil className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Move up"
                          disabled={index === 0}
                          onClick={() =>
                            run(movePlanItem(item.id, "up"), "Reordered")
                          }
                        >
                          <ArrowUp className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Move down"
                          disabled={index === sorted.length - 1}
                          onClick={() =>
                            run(movePlanItem(item.id, "down"), "Reordered")
                          }
                        >
                          <ArrowDown className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Delete"
                          onClick={() =>
                            run(deletePlanItem(item.id), "Item removed")
                          }
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={pending}
                        onClick={() =>
                          run(
                            setPlanItemStatus(
                              item.id,
                              item.status === "NOT_STARTED"
                                ? "IN_PROGRESS"
                                : "NOT_STARTED"
                            ),
                            "Status updated"
                          )
                        }
                      >
                        {item.status === "NOT_STARTED" ? (
                          <>
                            <Circle className="size-3" /> Start this item
                          </>
                        ) : item.status === "IN_PROGRESS" ? (
                          "Mark as not started"
                        ) : (
                          "Completed by mentor"
                        )}
                      </Button>
                    ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {active && role === "mentor" && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleAdd();
          }}
        >
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a learning item…"
          />
          <Button type="submit" disabled={pending || !newTitle.trim()}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Add
          </Button>
        </form>
      )}
    </div>
  );
}

function StatusSelect({
  status,
  onStatus,
  pending,
}: {
  status: PlanItem["status"];
  onStatus: (status: PlanItem["status"]) => void;
  pending: boolean;
}) {
  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => onStatus(e.target.value as PlanItem["status"])}
      className="h-6 rounded-md border border-input bg-background px-1.5 text-xs outline-none focus-visible:border-ring disabled:opacity-50"
    >
      <option value="NOT_STARTED">Not started</option>
      <option value="IN_PROGRESS">In progress</option>
      <option value="COMPLETED">Completed</option>
    </select>
  );
}