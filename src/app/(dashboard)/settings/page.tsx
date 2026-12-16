import { Topbar } from "@/components/layout/topbar";
import { requireSession } from "@/lib/session";

export default async function SettingsPage() {
  const session = await requireSession();

  return (
    <>
      <Topbar
        title="Settings"
        subtitle="Workspace access and configuration."
        userName={session.user.name}
      />

      <div className="panel max-w-2xl space-y-4 p-6">
        <div>
          <p className="text-sm text-ink-soft">Signed in as</p>
          <p className="font-medium">{session.user.email}</p>
        </div>
        <div>
          <p className="text-sm text-ink-soft">Role</p>
          <p className="font-medium capitalize">{session.user.role ?? "viewer"}</p>
        </div>
        <div>
          <p className="text-sm text-ink-soft">Access</p>
          <p className="font-medium">
            {session.user.role === "viewer"
              ? "View only — create, edit, and delete are disabled"
              : "Can create, edit, and delete records"}
          </p>
        </div>
        <p className="text-sm text-ink-soft">
          Membership is checked live on every write. Viewers can browse contacts,
          companies, and analytics but cannot mutate data.
        </p>
      </div>
    </>
  );
}
