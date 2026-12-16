/**
 * Upsert the view-only teammate account.
 * Usage: pnpm db:seed:viewer
 */
import { randomUUID } from "crypto";
import { hash } from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { memberships, organizations, users } from "../src/db/schema";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(connectionString);
const db = drizzle(sql, { schema });

const VIEWER_EMAIL = (
  process.env.SEED_VIEWER_EMAIL ?? "dev.carnot@gmail.com"
).toLowerCase();
const VIEWER_PASSWORD =
  process.env.SEED_VIEWER_PASSWORD ?? "Digit@lisCRM2026";
const VIEWER_NAME = process.env.SEED_VIEWER_NAME ?? "Dev Carnot";

async function main() {
  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, "digitalis"))
    .limit(1);

  if (!org) {
    throw new Error(
      'Organization "digitalis" not found. Run pnpm db:seed first.',
    );
  }

  const passwordHash = await hash(VIEWER_PASSWORD, 12);

  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, VIEWER_EMAIL))
    .limit(1);

  if (!user) {
    const [created] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        name: VIEWER_NAME,
        email: VIEWER_EMAIL,
        passwordHash,
      })
      .returning();
    user = created;
    console.log(`Created viewer user ${VIEWER_EMAIL}`);
  } else {
    await db
      .update(users)
      .set({ passwordHash, name: VIEWER_NAME })
      .where(eq(users.id, user.id));
    console.log(`Updated viewer user ${VIEWER_EMAIL}`);
  }

  const [membership] = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, user.id),
        eq(memberships.organizationId, org.id),
      ),
    )
    .limit(1);

  if (!membership) {
    await db.insert(memberships).values({
      organizationId: org.id,
      userId: user.id,
      role: "viewer",
    });
    console.log("Created viewer membership (role=viewer)");
  } else if (membership.role !== "viewer") {
    await db
      .update(memberships)
      .set({ role: "viewer" })
      .where(eq(memberships.id, membership.id));
    console.log(`Forced membership role to viewer (was ${membership.role})`);
  } else {
    console.log("Viewer membership already in place");
  }

  console.log(`\nTeammate login: ${VIEWER_EMAIL} / ${VIEWER_PASSWORD}`);
  console.log("Role: viewer (read-only — cannot create, edit, or delete)");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
