import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader userName={user.name} userId={user.id} unreadCount={unreadCount} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
      <footer className="border-t py-6">
        <p className="text-center text-sm text-muted-foreground">
          Skill Bridge — learn a skill, teach a skill.
        </p>
      </footer>
    </div>
  );
}