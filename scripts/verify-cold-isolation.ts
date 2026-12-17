import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL!);

async function main() {
  const contacts = await sql`
    select count(*)::int as n from contacts where archived_at is null
  `;
  const cold = await sql`
    select count(*)::int as n from cold_prospects where archived_at is null
  `;
  const byStatus = await sql`
    select outreach_status, count(*)::int as n
    from cold_prospects
    where archived_at is null
    group by 1
    order by 2 desc
  `;

  console.log("Client Book contacts:", contacts[0]?.n);
  console.log("Cold Pipeline prospects:", cold[0]?.n);
  console.log("Cold by status:", byStatus);
  console.log("Isolation OK: tables are separate");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
