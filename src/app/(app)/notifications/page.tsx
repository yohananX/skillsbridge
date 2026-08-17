import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { formatDateTime } from "@/lib/format";
import { NotificationList } from "@/components/notification-list";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-2xl grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unread > 0
              ? `${unread} unread`
              : "You're all caught up."}
          </p>
        </div>
        {unread > 0 && <MarkAllReadButton />}
      </div>
      <NotificationList
        notifications={notifications.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          href: n.href,
          read: n.read,
          createdAt: formatDateTime(n.createdAt),
        }))}
      />
    </div>
  );
}

function MarkAllReadButton() {
  return (
    <form action={async () => {
      "use server";
      const { markAllNotificationsRead } = await import("@/actions/notifications");
      await markAllNotificationsRead();
    }}>
      <button
        type="submit"
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Mark all as read
      </button>
    </form>
  );
}