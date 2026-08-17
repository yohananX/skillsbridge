"use client";

import { useRouter } from "next/navigation";
import { markNotificationRead } from "@/actions/notifications";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  title: string;
  message: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export function NotificationList({
  notifications,
}: {
  notifications: NotificationItem[];
}) {
  const router = useRouter();

  async function handleOpen(item: NotificationItem) {
    if (!item.read) {
      await markNotificationRead(item.id);
      router.refresh();
    }
    if (item.href) {
      router.push(item.href);
    }
  }

  if (notifications.length === 0) {
    return (
      <EmptyState
        title="No notifications yet"
        description="When someone requests mentorship, sends a message, or reviews you, it shows up here."
      />
    );
  }

  return (
    <div className="grid gap-2">
      {notifications.map((item) => (
        <button
          key={item.id}
          onClick={() => handleOpen(item)}
          className={cn(
            "grid gap-1 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50",
            !item.read && "border-primary/30 bg-primary/5"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "text-sm font-semibold",
                !item.read && "text-primary"
              )}
            >
              {item.title}
            </span>
            <span className="text-xs text-muted-foreground">
              {item.createdAt}
            </span>
          </div>
          {item.message && (
            <p className="text-sm text-muted-foreground">{item.message}</p>
          )}
        </button>
      ))}
    </div>
  );
}