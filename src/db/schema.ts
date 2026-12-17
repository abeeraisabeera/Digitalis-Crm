import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const relationshipStatuses = [
  "Retainer",
  "Active Client",
  "One-Off",
  "Bid Sent",
  "Reviewing",
  "Warm Lead",
  "On-Hold",
  "Web Down",
  "Follow",
  "Fallow",
  "Red Flags",
  "Ghosted",
  "Lost",
] as const;

export type RelationshipStatus = (typeof relationshipStatuses)[number];

/** Cold Pipeline statuses — separate from Client Book relationship statuses. */
export const coldOutreachStatuses = [
  "On-Hold",
  "Invite Sent",
  "Unengaged",
  "Connected",
  "Ghosted",
  "Converted",
  "Retainer",
  "Lost",
] as const;

export type ColdOutreachStatus = (typeof coldOutreachStatuses)[number];

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  image: text("image"),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [unique().on(t.provider, t.providerAccountId)],
);

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionToken: text("session_token").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull().unique(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    role: text("role").notNull().default("viewer"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique().on(t.organizationId, t.userId),
    unique("memberships_id_org_unique").on(t.id, t.organizationId),
  ],
);

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    name: text("name").notNull(),
    domain: text("domain"),
    industry: text("industry"),
    website: text("website"),
    country: text("country"),
    companyNotes: text("company_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id),
  },
  (t) => [unique("companies_id_org_unique").on(t.id, t.organizationId)],
);

export const contacts = pgTable(
  "contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    companyId: uuid("company_id"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    displayName: text("display_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    jobTitle: text("job_title"),
    relationshipStatus: text("relationship_status").notNull().default("Warm Lead"),
    firstContactDate: date("first_contact_date"),
    lastInteractionAt: timestamp("last_interaction_at", { withTimezone: true }),
    source: text("source").default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id),
  },
  (t) => [unique("contacts_id_org_unique").on(t.id, t.organizationId)],
);

export const addresses = pgTable("addresses", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  companyId: uuid("company_id"),
  contactId: uuid("contact_id"),
  addressLine1: text("address_line_1"),
  addressLine2: text("address_line_2"),
  suburb: text("suburb"),
  city: text("city"),
  state: text("state"),
  postcode: text("postcode"),
  country: text("country"),
  rawAddress: text("raw_address"),
  addressType: text("address_type").default("Business"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const interactions = pgTable("interactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  contactId: uuid("contact_id"),
  companyId: uuid("company_id"),
  interactionType: text("interaction_type").notNull(),
  direction: text("direction"),
  subject: text("subject"),
  description: text("description"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").references(() => users.id),
});

export const clientNotes = pgTable("client_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  contactId: uuid("contact_id"),
  companyId: uuid("company_id"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").references(() => users.id),
});

export const importBatches = pgTable("import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  filename: text("filename").notNull(),
  importType: text("import_type").notNull().default("client_spreadsheet"),
  status: text("status").notNull().default("pending"),
  totalRows: integer("total_rows").default(0),
  insertedRows: integer("inserted_rows").default(0),
  updatedRows: integer("updated_rows").default(0),
  skippedRows: integer("skipped_rows").default(0),
  errorRows: integer("error_rows").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdBy: text("created_by").references(() => users.id),
});

export const importRows = pgTable(
  "import_rows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => importBatches.id, { onDelete: "cascade" }),
    rowNumber: integer("row_number").notNull(),
    rawData: jsonb("raw_data").notNull(),
    action: text("action").default("pending"),
    contactId: uuid("contact_id").references(() => contacts.id),
    errorMessage: text("error_message"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [unique().on(t.batchId, t.rowNumber)],
);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  userId: text("user_id").references(() => users.id),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  action: text("action").notNull(),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Failed/successful login attempts for rate limiting (no passwords stored). */
export const loginAttempts = pgTable("login_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull(),
  ipHash: text("ip_hash").notNull(),
  success: boolean("success").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Cold Pipeline prospects — isolated from Client Book contacts/companies. */
export const coldProspects = pgTable(
  "cold_prospects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    businessName: text("business_name").notNull(),
    contactName: text("contact_name"),
    domain: text("domain"),
    website: text("website"),
    email: text("email"),
    phone: text("phone"),
    city: text("city"),
    state: text("state"),
    country: text("country"),
    rawAddress: text("raw_address"),
    industry: text("industry"),
    businessDetails: text("business_details"),
    linkedinUrl: text("linkedin_url"),
    outreachStatus: text("outreach_status").notNull().default("Invite Sent"),
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    source: text("source").default("manual"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    convertedAt: timestamp("converted_at", { withTimezone: true }),
    convertedContactId: uuid("converted_contact_id").references(() => contacts.id),
    convertedCompanyId: uuid("converted_company_id").references(() => companies.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id),
  },
  (t) => [unique("cold_prospects_id_org_unique").on(t.id, t.organizationId)],
);

export const coldProspectNotes = pgTable("cold_prospect_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  coldProspectId: uuid("cold_prospect_id")
    .notNull()
    .references(() => coldProspects.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").references(() => users.id),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  memberships: many(memberships),
  companies: many(companies),
  contacts: many(contacts),
  coldProspects: many(coldProspects),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [companies.organizationId],
    references: [organizations.id],
  }),
  contacts: many(contacts),
  addresses: many(addresses),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [contacts.organizationId],
    references: [organizations.id],
  }),
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
  addresses: many(addresses),
  interactions: many(interactions),
  notes: many(clientNotes),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  company: one(companies, {
    fields: [addresses.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [addresses.contactId],
    references: [contacts.id],
  }),
}));

export const interactionsRelations = relations(interactions, ({ one }) => ({
  contact: one(contacts, {
    fields: [interactions.contactId],
    references: [contacts.id],
  }),
  company: one(companies, {
    fields: [interactions.companyId],
    references: [companies.id],
  }),
}));

export const clientNotesRelations = relations(clientNotes, ({ one }) => ({
  contact: one(contacts, {
    fields: [clientNotes.contactId],
    references: [contacts.id],
  }),
  company: one(companies, {
    fields: [clientNotes.companyId],
    references: [companies.id],
  }),
}));

export const coldProspectsRelations = relations(coldProspects, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [coldProspects.organizationId],
    references: [organizations.id],
  }),
  notes: many(coldProspectNotes),
  convertedContact: one(contacts, {
    fields: [coldProspects.convertedContactId],
    references: [contacts.id],
  }),
  convertedCompany: one(companies, {
    fields: [coldProspects.convertedCompanyId],
    references: [companies.id],
  }),
}));

export const coldProspectNotesRelations = relations(coldProspectNotes, ({ one }) => ({
  prospect: one(coldProspects, {
    fields: [coldProspectNotes.coldProspectId],
    references: [coldProspects.id],
  }),
}));
