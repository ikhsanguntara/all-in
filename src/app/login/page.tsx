/* eslint-disable @next/next/no-img-element */
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession, resolvePostLoginRedirect } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { LoginForm, type DevQuickAccount } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

const devAccountsSchema = z.array(
  z.object({
    label: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(1),
  })
);

function getDevQuickAccounts(): DevQuickAccount[] {
  const env = getEnv();
  if (!env.ENABLE_DEV_QUICK_LOGIN || !env.DEV_QUICK_LOGIN_ACCOUNTS) {
    return [];
  }
  try {
    const raw = JSON.parse(env.DEV_QUICK_LOGIN_ACCOUNTS);
    const parsed = devAccountsSchema.safeParse(raw);
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    const target = await resolvePostLoginRedirect(session.user);
    redirect(target);
  }

  const devAccounts = getDevQuickAccounts();

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-zinc-950 px-4 py-8 text-zinc-100">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logo-ai.png"
            alt="All Interior Ops"
            className="mb-3 h-16 w-16 rounded-xl bg-black object-cover"
          />
          <h1 className="text-xl font-semibold tracking-tight text-white">
            All Interior Ops
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Manajemen Proyek Retail Mall Fit-Out
          </p>
        </div>

        <LoginForm devAccounts={devAccounts} />
      </div>
    </main>
  );
}
