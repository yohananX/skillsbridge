import { Badge } from "@/components/ui/badge";
import { Star, StarHalf } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

const MODE_LABELS: Record<string, string> = {
  ONLINE: "Online",
  PHYSICAL: "Physical",
  BOTH: "Online + Physical",
};

const REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CHANGES_REQUESTED: "Changes requested",
  ACCEPTED: "Accepted — awaiting agreement",
  DECLINED: "Declined",
  AGREED: "Agreed",
};

const MENTORSHIP_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  COMPLETED: "Completed",
};

const PLAN_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
};

const TASK_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  SUBMITTED: "Submitted",
  COMPLETED: "Completed",
};

const SESSION_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "Upcoming",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function ModeBadge({ mode, className }: { mode: string; className?: string }) {
  return (
    <Badge variant="outline" className={className}>
      {MODE_LABELS[mode] ?? mode}
    </Badge>
  );
}

export function PriceText({
  pricingType,
  price,
  className,
}: {
  pricingType: string;
  price: number | null;
  className?: string;
}) {
  if (pricingType === "FREE") {
    return <span className={cn("font-medium", className)}>Free</span>;
  }
  return (
    <span className={cn("font-medium", className)}>
      {formatNaira(price)}
    </span>
  );
}

export function RequestStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const variants: Record<string, string> = {
    PENDING: "bg-secondary text-secondary-foreground",
    CHANGES_REQUESTED: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    ACCEPTED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    DECLINED: "bg-destructive/10 text-destructive",
    AGREED: "bg-muted text-muted-foreground",
  };
  return (
    <Badge className={cn(variants[status] ?? "", className)}>
      {REQUEST_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function MentorshipStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <Badge
      variant={status === "ACTIVE" ? "default" : "outline"}
      className={className}
    >
      {MENTORSHIP_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function PlanStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const variants: Record<string, string> = {
    NOT_STARTED: "bg-muted text-muted-foreground",
    IN_PROGRESS: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  };
  return (
    <Badge variant="outline" className={cn(variants[status] ?? "", className)}>
      {PLAN_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function TaskStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const variants: Record<string, string> = {
    OPEN: "bg-muted text-muted-foreground",
    SUBMITTED: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  };
  return (
    <Badge variant="outline" className={cn(variants[status] ?? "", className)}>
      {TASK_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function SessionStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const variants: Record<string, string> = {
    UPCOMING: "bg-secondary text-secondary-foreground",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    CANCELLED: "bg-destructive/10 text-destructive",
  };
  return (
    <Badge variant="outline" className={cn(variants[status] ?? "", className)}>
      {SESSION_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function Stars({
  rating,
  size = "size-4",
}: {
  rating: number;
  size?: string;
}) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = rating >= i + 1;
        const half = !filled && rating > i;
        return (
          <span key={i} className={cn(size, filled ? "text-amber-500" : "text-muted-foreground/40")}>
            {half ? (
              <StarHalf className={cn(size, "text-amber-500")} fill="currentColor" />
            ) : (
              <Star className={cn(size, filled && "fill-current")} />
            )}
          </span>
        );
      })}
    </span>
  );
}