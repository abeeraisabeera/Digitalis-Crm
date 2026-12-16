import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { eq } from "drizzle-orm";
import { compare } from "bcryptjs";
import { db } from "@/db";
import { memberships, users } from "@/db/schema";
import {
  isLoginRateLimited,
  recordLoginAttempt,
} from "@/lib/login-rate-limit";
import {
  clampPassword,
  hashIp,
  isValidEmail,
  normalizeEmail,
} from "@/lib/security";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12, // 12 hours
    updateAge: 60 * 30,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        ipHash: { label: "IP", type: "text" },
      },
      async authorize(credentials) {
        const email = normalizeEmail(String(credentials?.email ?? ""));
        const password = clampPassword(String(credentials?.password ?? ""));
        const ipHash = String(credentials?.ipHash ?? hashIp("unknown")).slice(0, 64);

        if (!isValidEmail(email) || password.length < 8) {
          return null;
        }

        if (await isLoginRateLimited(email, ipHash)) {
          await recordLoginAttempt({ email, ipHash, success: false });
          return null;
        }

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        // Constant-ish failure path: still run a dummy compare when user missing
        const passwordHash =
          user?.passwordHash ??
          "$2b$12$GrVy2E4RAxuRlA1fivrJtuZzAUI6abPjJcVaVnzyKaJFDcQQeXrRu";

        const valid = await compare(password, passwordHash);
        if (!user?.passwordHash || !valid) {
          await recordLoginAttempt({ email, ipHash, success: false });
          return null;
        }

        const [membership] = await db
          .select()
          .from(memberships)
          .where(eq(memberships.userId, user.id))
          .limit(1);

        if (!membership?.organizationId) {
          await recordLoginAttempt({ email, ipHash, success: false });
          return null;
        }

        await recordLoginAttempt({ email, ipHash, success: true });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          organizationId: membership.organizationId,
          role: membership.role || "viewer",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.organizationId = (user as { organizationId?: string }).organizationId;
        token.role = (user as { role?: string }).role;
        token.roleCheckedAt = Date.now();
      }

      // Refresh live role/org every 5 minutes so demotions take effect
      const checkedAt = Number(token.roleCheckedAt ?? 0);
      const stale = !checkedAt || Date.now() - checkedAt > 5 * 60_000;

      if (token.sub && (user || stale)) {
        const [membership] = await db
          .select({
            organizationId: memberships.organizationId,
            role: memberships.role,
          })
          .from(memberships)
          .where(eq(memberships.userId, token.sub))
          .limit(1);

        if (!membership) {
          token.organizationId = undefined;
          token.role = undefined;
        } else {
          token.organizationId = membership.organizationId;
          token.role = membership.role;
        }
        token.roleCheckedAt = Date.now();
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.organizationId = token.organizationId as string | undefined;
        session.user.role = token.role as string | undefined;
      }
      return session;
    },
  },
});
