"use client";

import { CheckCircle2, LoaderCircle, ShieldCheck, UserCheck, UserRoundX, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ContributorStatus = "NOT_REQUESTED" | "PENDING" | "APPROVED" | "REJECTED";
type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
  contributorStatus: ContributorStatus;
  createdAt: string;
  _count: { readingProgress: number; savedResources: number };
};

export function UserManagementTable({ users, currentAdminId }: { users: ManagedUser[]; currentAdminId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function update(
    id: string,
    data: { role?: "USER" | "ADMIN"; isActive?: boolean; contributorStatus?: ContributorStatus },
  ) {
    setBusy(id);
    setMessage("");
    const response = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await response.json().catch(() => ({}));
    setBusy("");
    setMessage(response.ok ? "Account updated." : json.message || "The account could not be updated.");
    if (response.ok) router.refresh();
  }
  return (
    <div>
      {message ? (
        <div className="mb-4 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-muted" role="status">
          {message}
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-xl2 border border-line bg-paper">
        <table className="w-full min-w-[1050px] text-left">
          <thead className="border-b border-line bg-parchment text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-4">User</th>
              <th className="px-5 py-4">Role</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Discover contributor</th>
              <th className="px-5 py-4">Activity</th>
              <th className="px-5 py-4">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((user) => {
              const self = user.id === currentAdminId;
              return (
                <tr key={user.id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold">
                      {user.name}
                      {self ? " (you)" : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">{user.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      className="field !w-36"
                      value={user.role}
                      disabled={self || busy === user.id}
                      onChange={(event) => void update(user.id, { role: event.target.value as "USER" | "ADMIN" })}
                    >
                      <option value="USER">User</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      disabled={self || busy === user.id}
                      className={
                        user.isActive
                          ? "inline-flex items-center gap-2 rounded-full bg-brandSoft px-3 py-2 text-xs font-bold text-brand"
                          : "inline-flex items-center gap-2 rounded-full bg-claySoft px-3 py-2 text-xs font-bold text-clay"
                      }
                      onClick={() => void update(user.id, { isActive: !user.isActive })}
                    >
                      {busy === user.id ? (
                        <LoaderCircle className="animate-spin" size={14} />
                      ) : user.isActive ? (
                        <UserCheck size={14} />
                      ) : (
                        <UserRoundX size={14} />
                      )}{" "}
                      {user.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    {user.role === "ADMIN" ? (
                      <span className="text-xs text-muted">Admin access</span>
                    ) : user.contributorStatus === "PENDING" ? (
                      <div className="flex gap-2">
                        <button
                          className="btn-quiet border border-line !min-h-9 !px-3 text-brand"
                          disabled={busy === user.id}
                          onClick={() => void update(user.id, { contributorStatus: "APPROVED" })}
                        >
                          <CheckCircle2 size={15} />
                          Approve
                        </button>
                        <button
                          className="btn-quiet border border-line !min-h-9 !px-3 text-clay"
                          disabled={busy === user.id}
                          onClick={() => void update(user.id, { contributorStatus: "REJECTED" })}
                        >
                          <XCircle size={15} />
                          Reject
                        </button>
                      </div>
                    ) : (
                      <select
                        className="field !w-44"
                        value={user.contributorStatus}
                        disabled={busy === user.id}
                        onChange={(event) =>
                          void update(user.id, { contributorStatus: event.target.value as ContributorStatus })
                        }
                      >
                        <option value="NOT_REQUESTED">Not requested</option>
                        <option value="PENDING">Pending</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                      </select>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm text-muted">
                    {user._count.readingProgress} chapters · {user._count.savedResources} saves
                  </td>
                  <td className="px-5 py-4 text-sm text-muted">{new Date(user.createdAt).toLocaleDateString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        <ShieldCheck size={14} />
        Contributor is a separate Discover permission, not a third user role. Approved contributors submit drafts;
        Admins still publish.
      </p>
    </div>
  );
}
