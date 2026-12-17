import { AccountMenu } from "@/components/layout/account-menu";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ExpandableSearch } from "@/components/animations";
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
    <header className="mb-6 flex items-start justify-between gap-3 sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="pt-1">
          <MobileNav />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-ink-soft">
            Digitalis CRM
          </p>
          <h1 className="font-display mt-1 text-2xl text-ink sm:text-3xl md:text-4xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-2xl text-sm text-ink-soft md:text-base">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 pt-0.5 sm:gap-3">
        <form action="/contacts" className="flex items-center">
          <ExpandableSearch
            name="q"
            placeholder="Search contacts…"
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
