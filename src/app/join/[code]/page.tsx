import Link from "next/link";
import { prisma } from "@/lib/db";
import JoinForm from "./JoinForm";

export const dynamic = "force-dynamic";

// Landing page for an invite link. Validates the code and either shows the
// account-creation form or a friendly error.
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const invite = await prisma.invite.findUnique({
    where: { code },
    include: { org: true },
  });

  let error: string | null = null;
  if (!invite) error = "This invite link is invalid.";
  else if (invite.acceptedAt) error = "This invite has already been used.";
  else if (invite.expiresAt < new Date()) error = "This invite has expired.";

  return (
    <main className="flex min-h-screen items-center justify-center p-6 dark:bg-ink-950">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-ink-700 dark:bg-ink-900">
        {error || !invite ? (
          <>
            <h1 className="text-2xl font-bold text-brand dark:text-brand-light">Invite unavailable</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">{error}</p>
            <p className="mt-4 text-sm text-slate-500 dark:text-zinc-400">
              Ask your admin for a new invite, or{" "}
              <Link href="/login" className="font-medium text-brand hover:underline">
                sign in
              </Link>
              .
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-brand dark:text-brand-light">Join {invite.org.name}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              You were invited as <strong>{invite.role.toLowerCase()}</strong>. Set up your account.
            </p>
            <JoinForm code={invite.code} email={invite.email} />
          </>
        )}
      </div>
    </main>
  );
}
