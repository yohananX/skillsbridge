"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { createReview } from "@/actions/reviews";
import { reviewSchema, type ReviewInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/empty-state";
import { Stars } from "@/components/labels";
import { cn } from "@/lib/utils";

export function ReviewPanel({
  mentorshipId,
  role,
  completed,
  existing,
}: {
  mentorshipId: string;
  role: "mentor" | "learner";
  completed: boolean;
  existing: { rating: number; text: string | null; createdAt: string } | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ReviewInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, text: "" },
  });

  if (existing) {
    return (
      <div className="grid gap-2">
        <Stars rating={existing.rating} />
        <p className="text-sm text-muted-foreground">
          You reviewed this mentorship {existing.createdAt}.
        </p>
        {existing.text && (
          <p className="whitespace-pre-wrap text-sm">{existing.text}</p>
        )}
      </div>
    );
  }

  if (!completed) {
    return (
      <EmptyState
        title="Review after completion"
        description="Once the mentorship is marked as completed, you can rate your experience."
      />
    );
  }

  if (role !== "learner") {
    return (
      <EmptyState
        title="No review yet"
        description="The learner can rate this mentorship once it is completed."
      />
    );
  }

  async function handleSubmitForm(values: ReviewInput) {
    setPending(true);
    const result = await createReview(mentorshipId, values);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Review published");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(handleSubmitForm)} className="grid gap-4">
      <div className="grid gap-2">
        <Label>Your rating</Label>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const value = i + 1;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${value} star${value > 1 ? "s" : ""}`}
                onMouseEnter={() => setHover(value)}
                onMouseLeave={() => setHover(0)}
                onClick={() => {
                  setRating(value);
                  setValue("rating", value);
                }}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={cn(
                    "size-7",
                    (hover || rating) >= value
                      ? "fill-amber-500 text-amber-500"
                      : "text-muted-foreground/40"
                  )}
                />
              </button>
            );
          })}
          {rating > 0 && (
            <span className="ml-2 text-sm font-medium">{rating} of 5</span>
          )}
        </div>
        {errors.rating && (
          <p className="text-sm text-destructive">{errors.rating.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="review-text">Your experience (optional)</Label>
        <Textarea
          id="review-text"
          rows={4}
          placeholder="What was it like learning with this mentor?"
          {...register("text")}
        />
        {errors.text && (
          <p className="text-sm text-destructive">{errors.text.message}</p>
        )}
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Publishing…" : "Publish review"}
      </Button>
    </form>
  );
}