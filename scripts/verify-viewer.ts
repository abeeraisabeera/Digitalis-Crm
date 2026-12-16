import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { memberships, users } from "../src/db/schema";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = drizzle(neon(connectionString), { schema });

const EDIT_ROLES = new Set(["owner", "admin", "editor"]);

async function main() {
  const email = "dev.carnot@gmail.com";
  const password = "Digit@lisCRM2026";

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user?.passwordHash) throw new Error("Viewer user missing");

  const ok = await compare(password, user.passwordHash);
  if (!ok) throw new Error("Viewer password does not match");

  const [membership] = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, user.id))
    .limit(1);

  if (!membership || membership.role !== "viewer") {
    throw new Error(`Expected viewer role, got ${membership?.role}`);
  }

  if (EDIT_ROLES.has(membership.role)) {
    throw new Error("Viewer incorrectly has edit role");
  }

  console.log("OK: viewer credentials valid");
  console.log("OK: role=viewer (cannot edit/delete)");
  console.log(`OK: org=${membership.organizationId}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
