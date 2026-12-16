import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { memberships } from "@/db/schema";
import { EDIT_ROLES, MANAGE_ROLES } from "@/lib/rbac";
import { requireSession } from "@/lib/session";

const VALID_ROLES = new Set(["owner", "admin", "editor", "viewer"]);

export { canEdit, canManage, isViewer } from "@/lib/rbac";

/** Fresh membership check from DB — do not trust JWT role alone for writes. */
export async function getLiveMembership(userId: string) {
  const [membership] = await db
    .select({
      id: memberships.id,
      organizationId: memberships.organizationId,
      role: memberships.role,
    })
    .from(memberships)
    .where(eq(memberships.userId, userId))
    .limit(1);

  if (!membership || !VALID_ROLES.has(membership.role)) return null;
  return membership;
}

export async function requireEditor() {
  const session = await requireSession();
  const membership = await getLiveMembership(session.user.id);

  if (
    !membership ||
    membership.organizationId !== session.user.organizationId ||
    !EDIT_ROLES.has(membership.role)
  ) {
    redirect("/?error=forbidden");
  }

  return {
    ...session,
    user: {
      ...session.user,
      role: membership.role,
      organizationId: membership.organizationId,
    },
  };
}

export async function requireManager() {
  const session = await requireSession();
  const membership = await getLiveMembership(session.user.id);

  if (
    !membership ||
    membership.organizationId !== session.user.organizationId ||
    !MANAGE_ROLES.has(membership.role)
  ) {
    redirect("/?error=forbidden");
  }

  return {
    ...session,
    user: {
      ...session.user,
      role: membership.role,
      organizationId: membership.organizationId,
    },
  };
}

/** Ensure the caller belongs to the org they're querying. */
export async function requireOrgAccess(organizationId: string) {
  const session = await requireSession();
  if (!session.user.organizationId || session.user.organizationId !== organizationId) {
    redirect("/login");
  }

  const membership = await getLiveMembership(session.user.id);
  if (!membership || membership.organizationId !== organizationId) {
    redirect("/login");
  }

  return {
    ...session,
    user: {
      ...session.user,
      role: membership.role,
      organizationId: membership.organizationId,
    },
  };
}
