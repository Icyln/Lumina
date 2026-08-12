import { AdminNotificationList } from "@/features/admin/admin-notification-list";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Admin Notifications" };

export default async function AdminNotificationsPage() {
  const admin = await requireAdmin();
  const notices = await prisma.notification.findMany({
    where: { userId: admin.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header>
        <p className="eyebrow">Administration updates</p>
        <h1 className="page-title mt-3">Notifications</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Contributor requests and other Admin attention items appear here so you do not have to discover them manually
          in management pages.
        </p>
      </header>
      <AdminNotificationList
        notices={notices.map((notice) => ({
          ...notice,
          createdAt: notice.createdAt.toISOString(),
          readAt: notice.readAt?.toISOString() || null,
        }))}
      />
    </div>
  );
}
