import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { Card, Badge } from "@/components/ui";
import InviteForm from "./InviteForm";
import { revokeInvite, removeMember } from "./_actions";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [members, invites] = await Promise.all([
    prisma.user.findMany({
      where: { orgId: user.orgId },
      include: { _count: { select: { ownedIntegrations: true, actions: true } } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    prisma.invite.findMany({
      where: { orgId: user.orgId, acceptedAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-sm text-slate-500">
          Invite members to your organization. Each member monitors their own integrations; you
          oversee everyone&apos;s activity.
        </p>
      </div>

      <Card title="Invite a member">
        {!emailConfigured() && (
          <p className="mb-3 rounded-none bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            Email isn&apos;t configured, so invites won&apos;t send automatically — you&apos;ll get a
            copyable join link to share. (Set <code>RESEND_API_KEY</code> + <code>EMAIL_FROM</code> to auto-send.)
          </p>
        )}
        <InviteForm />
      </Card>

      {invites.length > 0 && (
        <Card title="Pending invites">
          <ul className="divide-y divide-slate-100 dark:divide-ink-800">
            {invites.map((inv) => {
              const expired = inv.expiresAt < new Date();
              return (
                <li key={inv.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <span className="font-medium">{inv.email}</span>{" "}
                    <Badge tone={inv.role === "ADMIN" ? "indigo" : "slate"}>{inv.role}</Badge>{" "}
                    {expired ? (
                      <Badge tone="amber">expired</Badge>
                    ) : (
                      <span className="text-xs text-slate-400">expires {inv.expiresAt.toLocaleDateString()}</span>
                    )}
                  </div>
                  <form action={revokeInvite}>
                    <input type="hidden" name="inviteId" value={inv.id} />
                    <button className="text-xs font-semibold text-red-600 hover:underline">Revoke</button>
                  </form>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card title="Members">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-400">
              <tr>
                <th className="pb-2">Name</th>
                <th className="pb-2">Email</th>
                <th className="pb-2">Role</th>
                <th className="pb-2">Integrations</th>
                <th className="pb-2">Actions</th>
                <th className="pb-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-ink-800">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 font-medium">
                    {m.name}
                    {m.id === user.id && <span className="ml-1 text-xs text-slate-400">(you)</span>}
                  </td>
                  <td className="py-2 text-slate-500">{m.email}</td>
                  <td className="py-2">
                    <Badge tone={m.role === "ADMIN" ? "indigo" : "slate"}>{m.role}</Badge>
                  </td>
                  <td className="py-2 text-slate-500">{m._count.ownedIntegrations}</td>
                  <td className="py-2 text-slate-500">{m._count.actions}</td>
                  <td className="py-2 text-right">
                    {m.id !== user.id && (
                      <form action={removeMember}>
                        <input type="hidden" name="userId" value={m.id} />
                        <button className="text-xs font-semibold text-red-600 hover:underline">Remove</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
