import Link from "next/link";
import { ArrowRight, FileCheck2, FileClock, LibraryBig, UserCheck, UserRoundX, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Admin Dashboard" };
export default async function AdminDashboard() {
  await requireAdmin();
  const [users, activeUsers, inactiveUsers, published, drafts, saved, recentUsers, recentResources] = await Promise.all(
    [
      prisma.user.count({ where: { role: "USER" } }),
      prisma.user.count({ where: { role: "USER", isActive: true } }),
      prisma.user.count({ where: { role: "USER", isActive: false } }),
      prisma.christianResource.count({ where: { status: "PUBLISHED" } }),
      prisma.christianResource.count({ where: { status: "DRAFT" } }),
      prisma.savedResource.count(),
      prisma.user.findMany({
        where: { role: "USER" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, name: true, email: true, isActive: true, createdAt: true },
      }),
      prisma.christianResource.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, title: true, type: true, status: true, updatedAt: true },
      }),
    ],
  );
  const cards = [
    { label: "Users", value: users, icon: Users, color: "text-brand bg-brandSoft" },
    { label: "Active users", value: activeUsers, icon: UserCheck, color: "text-blue bg-blueSoft" },
    { label: "Inactive users", value: inactiveUsers, icon: UserRoundX, color: "text-clay bg-claySoft" },
    { label: "Published resources", value: published, icon: FileCheck2, color: "text-brand bg-brandSoft" },
    { label: "Draft resources", value: drafts, icon: FileClock, color: "text-gold bg-goldSoft" },
    { label: "Resource saves", value: saved, icon: LibraryBig, color: "text-purple bg-purpleSoft" },
  ];
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Administration overview</p>
        <h1 className="page-title mt-3">Dashboard</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Manage access and maintain Lumina’s curated Christian resource collection.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <section key={label} className="card p-5">
            <span className={`grid size-11 place-items-center rounded-xl ${color}`}>
              <Icon size={20} />
            </span>
            <p className="mt-4 text-3xl font-bold">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </section>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">New accounts</p>
              <h2 className="mt-2 text-2xl font-semibold">Recent users</h2>
            </div>
            <Link href="/admin/users" className="text-sm font-semibold text-brand">
              Manage <ArrowRight className="inline" size={15} />
            </Link>
          </div>
          <div className="mt-5 divide-y divide-line">
            {recentUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-xs text-muted">{user.email}</p>
                </div>
                <span className={user.isActive ? "chip !bg-brandSoft !text-brand" : "chip !bg-claySoft !text-clay"}>
                  {user.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Content activity</p>
              <h2 className="mt-2 text-2xl font-semibold">Recently updated</h2>
            </div>
            <Link href="/admin/resources" className="text-sm font-semibold text-brand">
              Manage <ArrowRight className="inline" size={15} />
            </Link>
          </div>
          <div className="mt-5 divide-y divide-line">
            {recentResources.map((resource) => (
              <Link
                href={`/admin/resources/${resource.id}`}
                key={resource.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-semibold">{resource.title}</p>
                  <p className="text-xs text-muted">{resource.type.replace(/_/g, " ")}</p>
                </div>
                <span className="chip">{resource.status}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
