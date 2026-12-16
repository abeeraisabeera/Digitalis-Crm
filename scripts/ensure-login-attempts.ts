import { neon } from "@neondatabase/serverless";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(connectionString);

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS login_attempts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      email text NOT NULL,
      ip_hash text NOT NULL,
      success boolean DEFAULT false NOT NULL,
      created_at timestamptz DEFAULT now() NOT NULL
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS login_attempts_email_created_idx
    ON login_attempts (email, created_at)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS login_attempts_ip_created_idx
    ON login_attempts (ip_hash, created_at)
  `;

  const rows = await sql`
    SELECT u.email, m.role
    FROM users u
    JOIN memberships m ON m.user_id = u.id
    WHERE u.email = 'dev.carnot@gmail.com'
  `;

  console.log("login_attempts table ready");
  console.log("viewer:", rows);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
