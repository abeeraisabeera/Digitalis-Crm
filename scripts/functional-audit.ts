/**
 * Functional / integration audit against the live Neon database.
 * Run: pnpm test:functional
 */
import { createHash, randomUUID } from "crypto";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import path from "path";
import { compare, hash } from "bcryptjs";
import { and, count, eq, isNull } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import {
  contacts,
  loginAttempts,
  memberships,
  organizations,
  users,
} from "../src/db/schema";
import {
  isLoginRateLimited,
  recordLoginAttempt,
} from "../src/lib/login-rate-limit";
import { canEdit } from "../src/lib/rbac";
import { isUuid, normalizeEmail } from "../src/lib/security";

type Result = { name: string; pass: boolean; detail?: string };

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = drizzle(neon(connectionString), { schema });
const results: Result[] = [];

function check(name: string, pass: boolean, detail?: string) {
  results.push({ name, pass, detail });
  const mark = pass ? "PASS" : "FAIL";
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, "digitalis"))
    .limit(1);
  check("Organization digitalis exists", Boolean(org), org?.id);

  const [owner] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      role: memberships.role,
      organizationId: memberships.organizationId,
    })
    .from(users)
    .innerJoin(memberships, eq(memberships.userId, users.id))
    .where(eq(memberships.role, "owner"))
    .limit(1);

  check("Owner membership exists", Boolean(owner), owner?.email ?? undefined);
  check("Owner canEdit=true", canEdit(owner?.role), owner?.role);

  const [viewer] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      role: memberships.role,
      organizationId: memberships.organizationId,
    })
    .from(users)
    .innerJoin(memberships, eq(memberships.userId, users.id))
    .where(eq(users.email, "dev.carnot@gmail.com"))
    .limit(1);

  check(
    "Viewer account exists",
    Boolean(viewer),
    viewer?.email ?? "missing",
  );
  check("Viewer role is viewer", viewer?.role === "viewer", viewer?.role);
  check("Viewer canEdit=false", !canEdit(viewer?.role));

  if (viewer?.passwordHash) {
    const ok = await compare("Digit@lisCRM2026", viewer.passwordHash);
    check("Viewer password authenticates", ok);
  } else {
    check("Viewer password authenticates", false, "no hash");
  }

  check(
    "Viewer and owner share organization",
    Boolean(owner && viewer && owner.organizationId === viewer.organizationId),
  );

  const [active] = await db
    .select({ value: count() })
    .from(contacts)
    .where(
      and(
        eq(contacts.organizationId, org!.id),
        isNull(contacts.archivedAt),
      ),
    );
  check(
    "Active contacts loaded for org",
    Number(active?.value ?? 0) > 0,
    String(active?.value ?? 0),
  );

  // Soft-delete round-trip (create → archive → verify hidden → hard delete)
  const probeId = randomUUID();
  await db.insert(contacts).values({
    id: probeId,
    organizationId: org!.id,
    displayName: "__functional_probe__",
    relationshipStatus: "Warm Lead",
    source: "test",
  });

  await db
    .update(contacts)
    .set({ archivedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(contacts.id, probeId), eq(contacts.organizationId, org!.id)));

  const [stillActive] = await db
    .select({ id: contacts.id })
    .from(contacts)
    .where(
      and(
        eq(contacts.id, probeId),
        eq(contacts.organizationId, org!.id),
        isNull(contacts.archivedAt),
      ),
    )
    .limit(1);

  check("Soft-deleted contact excluded from active queries", !stillActive);
  check("Probe contact id is UUID", isUuid(probeId));

  await db.delete(contacts).where(eq(contacts.id, probeId));

  // Login rate-limit plumbing
  const probeEmail = normalizeEmail(`probe+${Date.now()}@example.com`);
  const ipHash = createHash("sha256").update("functional-audit").digest("hex").slice(0, 32);

  for (let i = 0; i < 8; i++) {
    await recordLoginAttempt({ email: probeEmail, ipHash, success: false });
  }
  const limited = await isLoginRateLimited(probeEmail, ipHash);
  check("Login rate limit trips after 8 failures", limited);

  await db.delete(loginAttempts).where(eq(loginAttempts.email, probeEmail));

  // bcrypt cost sanity for new hashes
  const sample = await hash("Digit@lisCRM2026", 12);
  check("bcrypt hash verifies", await compare("Digit@lisCRM2026", sample));

  const failed = results.filter((r) => !r.pass);
  const summary = {
    ranAt: new Date().toISOString(),
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    results,
  };

  const outDir = path.resolve(process.cwd(), "test-results");
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  writeFileSync(
    path.join(outDir, "functional-audit.json"),
    JSON.stringify(summary, null, 2),
  );

  console.log(
    `\nFunctional audit: ${summary.passed}/${summary.total} passed`,
  );
  if (failed.length) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
