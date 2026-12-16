const EDIT_ROLES = new Set(["owner", "admin", "editor"]);
const MANAGE_ROLES = new Set(["owner", "admin"]);

export function canEdit(role?: string | null) {
  return EDIT_ROLES.has(role ?? "viewer");
}

export function canManage(role?: string | null) {
  return MANAGE_ROLES.has(role ?? "viewer");
}

export function isViewer(role?: string | null) {
  return (role ?? "viewer") === "viewer";
}

export { EDIT_ROLES, MANAGE_ROLES };
