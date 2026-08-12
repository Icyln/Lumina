import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const unread = await prisma.notification.count({ where: { userId: admin.id, readAt: null } });
  return (
    <AdminShell userName={admin.name} unread={unread}>
      {children}
    </AdminShell>
  );
}
