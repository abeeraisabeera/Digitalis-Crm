import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginAttempts } from "@/db/schema";
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MINUTES } from "@/lib/security";

export async function isLoginRateLimited(email: string, ipHash: string) {
  const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60_000);

  const [byEmail] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.email, email),
        eq(loginAttempts.success, false),
        gte(loginAttempts.createdAt, since),
      ),
    );

  const [byIp] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ipHash, ipHash),
        eq(loginAttempts.success, false),
        gte(loginAttempts.createdAt, since),
      ),
    );

  return (
    Number(byEmail?.value ?? 0) >= LOGIN_MAX_FAILURES ||
    Number(byIp?.value ?? 0) >= LOGIN_MAX_FAILURES
  );
}

export async function recordLoginAttempt(input: {
  email: string;
  ipHash: string;
  success: boolean;
}) {
  await db.insert(loginAttempts).values({
    email: input.email,
    ipHash: input.ipHash,
    success: input.success,
  });
}
