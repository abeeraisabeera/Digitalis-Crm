import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";
import {
  clampPassword,
  hashIp,
  isValidEmail,
  normalizeEmail,
  safeCallbackUrl,
} from "@/lib/security";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");

  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);

  async function loginAction(formData: FormData) {
    "use server";

    const email = normalizeEmail(String(formData.get("email") ?? ""));
    const password = clampPassword(String(formData.get("password") ?? ""));
    const headerStore = await headers();
    const forwarded = headerStore.get("x-forwarded-for");
    const ip =
      forwarded?.split(",")[0]?.trim() ||
      headerStore.get("x-real-ip") ||
      "unknown";
    const ipHash = hashIp(ip);

    if (!isValidEmail(email) || password.length < 8) {
      redirect("/login?error=CredentialsSignin");
    }

    try {
      await signIn("credentials", {
        email,
        password,
        ipHash,
        redirectTo: safeCallbackUrl(String(formData.get("callbackUrl") ?? callbackUrl)),
      });
    } catch (error) {
      if (error instanceof AuthError) {
        redirect("/login?error=CredentialsSignin");
      }
      throw error;
    }
  }

  return (
    <main className="soft-grid flex min-h-screen items-center justify-center p-6">
      <div className="panel w-full max-w-md p-8">
        <p className="font-display text-3xl text-ink">Digitalis</p>
        <p className="mt-2 text-ink-soft">
          Sign in to your client intelligence workspace.
        </p>

        {params.error ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-danger-soft px-3 py-2 text-sm text-danger">
            Sign-in failed. Check your email and password, or try again later if
            you&apos;ve had several failed attempts.
          </div>
        ) : null}

        <form action={loginAction} className="mt-8 space-y-4" autoComplete="on">
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <label className="block text-sm font-medium text-ink">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              maxLength={254}
              className="input-field mt-1.5"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              minLength={8}
              maxLength={128}
              className="input-field mt-1.5"
            />
          </label>
          <button type="submit" className="btn btn-primary w-full">
            Enter workspace
          </button>
        </form>
      </div>
    </main>
  );
}
