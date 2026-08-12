import { NotificationList } from "@/features/notifications/notification-list";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Notifications" };
export default async function NotificationsPage() {
  const user = await requireUser();
  const notices = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <p className="eyebrow">Useful updates only</p>
        <h1 className="page-title mt-3">Notifications</h1>
        <p className="mt-3 text-base leading-7 text-muted">
          Community activity, reading updates, and official Lumina notices are grouped so important updates are easier
          to scan. Open any notification to jump directly to the related page.
        </p>
      </header>
      <NotificationList
        notices={notices.map((notice) => ({
          ...notice,
          createdAt: notice.createdAt.toISOString(),
          readAt: notice.readAt?.toISOString() || null,
        }))}
      />
    </div>
  );
}
