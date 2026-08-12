import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });
  return (
    <AppShell userName={user.name} userAvatarUrl={user.avatarUrl} unread={unread} isDemo={user.isDemo}>
      {children}
    </AppShell>
  );
}
