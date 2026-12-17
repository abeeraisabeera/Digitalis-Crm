import { neon } from "@neondatabase/serverless";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const sql = neon(connectionString);

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS cold_prospects (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      organization_id uuid NOT NULL REFERENCES organizations(id),
      business_name text NOT NULL,
      contact_name text,
      domain text,
      website text,
      email text,
      city text,
      state text,
      country text,
      raw_address text,
      industry text,
      business_details text,
      linkedin_url text,
      outreach_status text NOT NULL DEFAULT 'Invite Sent',
      last_contacted_at timestamptz,
      source text DEFAULT 'manual',
      converted_at timestamptz,
      converted_contact_id uuid REFERENCES contacts(id),
      converted_company_id uuid REFERENCES companies(id),
      created_at timestamptz DEFAULT now() NOT NULL,
      updated_at timestamptz DEFAULT now() NOT NULL,
      archived_at timestamptz,
      created_by text REFERENCES users(id)
    )
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS cold_prospects_id_org_unique
    ON cold_prospects (id, organization_id)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS cold_prospects_org_status_idx
    ON cold_prospects (organization_id, outreach_status)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS cold_prospects_org_archived_idx
    ON cold_prospects (organization_id, archived_at)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cold_prospect_notes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      organization_id uuid NOT NULL REFERENCES organizations(id),
      cold_prospect_id uuid NOT NULL REFERENCES cold_prospects(id) ON DELETE CASCADE,
      content text NOT NULL,
      created_at timestamptz DEFAULT now() NOT NULL,
      updated_at timestamptz DEFAULT now() NOT NULL,
      created_by text REFERENCES users(id)
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS cold_prospect_notes_prospect_idx
    ON cold_prospect_notes (cold_prospect_id, created_at)
  `;

  await sql`ALTER TABLE cold_prospects ADD COLUMN IF NOT EXISTS phone text`;
  await sql`
    ALTER TABLE cold_prospects
    ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false
  `;

  console.log("cold_prospects + cold_prospect_notes ready");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
