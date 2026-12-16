import { Search } from "lucide-react";
import { AccountMenu } from "@/components/layout/account-menu";
import { auth, signOut } from "@/lib/auth";

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

export async function Topbar({
  title,
  subtitle,
  userName,
}: {
  title: string;
  subtitle?: string;
  userName?: string | null;
}) {
  const session = await auth();

  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.16em] text-ink-soft">
          Digitalis CRM
        </p>
        <h1 className="font-display mt-1 text-3xl text-ink md:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-ink-soft">{subtitle}</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form action="/contacts" className="relative min-w-[240px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-soft"
            aria-hidden
          />
          <input
            name="q"
            placeholder="Search contacts, companies…"
            className="input-field has-leading-icon"
          />
        </form>

        <AccountMenu
          userName={userName ?? session?.user?.name}
          userEmail={session?.user?.email}
          signOutAction={signOutAction}
        />
      </div>
    </header>
  );
}
