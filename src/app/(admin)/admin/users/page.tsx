import { Search } from "lucide-react";
import { UserManagementTable } from "@/features/admin/user-management-table";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "User Management" };
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; contributor?: string }>;
}) {
  const admin = await requireAdmin();
  const filters = await searchParams;
  const query = filters.q?.trim() || "";
  const users = await prisma.user.findMany({
    where: {
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(filters.role === "USER" || filters.role === "ADMIN" ? { role: filters.role } : {}),
      ...(filters.status === "active" ? { isActive: true } : filters.status === "inactive" ? { isActive: false } : {}),
      ...(["NOT_REQUESTED", "PENDING", "APPROVED", "REJECTED"].includes(filters.contributor || "")
        ? { contributorStatus: filters.contributor as "NOT_REQUESTED" | "PENDING" | "APPROVED" | "REJECTED" }
        : {}),
    },
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      contributorStatus: true,
      createdAt: true,
      _count: { select: { readingProgress: true, savedResources: true } },
    },
  });
  return (
    <div className="space-y-7">
      <header>
        <p className="eyebrow">Access administration</p>
        <h1 className="page-title mt-3">User management</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Search accounts, manage User/Admin access, and review Discover contributor permission requests.
        </p>
      </header>
      <form className="card grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[1fr_150px_150px_190px_auto]">
        <label className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3">
          <Search size={17} className="text-muted" />
          <input
            className="h-11 w-full bg-transparent text-sm outline-none"
            name="q"
            defaultValue={query}
            placeholder="Search name or email"
          />
        </label>
        <select className="field" name="role" defaultValue={filters.role || ""}>
          <option value="">All roles</option>
          <option value="USER">Users</option>
          <option value="ADMIN">Admins</option>
        </select>
        <select className="field" name="status" defaultValue={filters.status || ""}>
          <option value="">All account statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select className="field" name="contributor" defaultValue={filters.contributor || ""}>
          <option value="">All contributor statuses</option>
          <option value="PENDING">Contributor requests</option>
          <option value="APPROVED">Contributors approved</option>
          <option value="REJECTED">Contributors rejected</option>
          <option value="NOT_REQUESTED">Not requested</option>
        </select>
        <button className="btn-primary">Filter</button>
      </form>
      <UserManagementTable
        users={users.map((user) => ({ ...user, createdAt: user.createdAt.toISOString() }))}
        currentAdminId={admin.id}
      />
    </div>
  );
}
