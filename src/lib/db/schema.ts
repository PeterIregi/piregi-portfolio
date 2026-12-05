import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  date,
  jsonb,
  bigint,
  primaryKey,
  uniqueIndex,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  role: text("role").notNull().default("admin"),
  // Incremented on password reset so every session minted before it stops
  // validating (design.md §4: sessions are revoked on credential change).
  // The JWT stores the version it was signed with and the session callback
  // compares it against this column on each request (#97).
  tokenVersion: integer("token_version").notNull().default(0),
  lastLogin: timestamp("last_login", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}).enableRLS();

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
}).enableRLS();

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    coverMediaId: uuid("cover_media_id").references(() => mediaAssets.id),
    techStack: text("tech_stack").array().notNull().default([]),
    tags: text("tags").array().notNull().default([]),
    projectUrl: text("project_url"),
    repoUrl: text("repo_url"),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [check("projects_status", sql`${t.status} IN ('draft', 'published')`)]
).enableRLS();

export const projectGallery = pgTable(
  "project_gallery",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.mediaId] })]
).enableRLS();

export const experiences = pgTable("experiences", {
  id: uuid("id").defaultRandom().primaryKey(),
  roleTitle: text("role_title").notNull(),
  organization: text("organization").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  description: text("description").notNull(),
  type: text("type").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
}).enableRLS();

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  proficiency: integer("proficiency"),
}).enableRLS();

export const testimonials = pgTable("testimonials", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorName: text("author_name").notNull(),
  authorTitle: text("author_title").notNull(),
  company: text("company"),
  quote: text("quote").notNull(),
  avatarMediaId: uuid("avatar_media_id").references(() => mediaAssets.id),
  sortOrder: integer("sort_order").notNull().default(0),
}).enableRLS();

export const cvFiles = pgTable(
  "cv_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storagePath: text("storage_path").notNull(),
    originalFilename: text("original_filename").notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow().notNull(),
    isActive: boolean("is_active").notNull().default(false),
    downloadCount: integer("download_count").notNull().default(0),
  },
  (t) => [
    uniqueIndex("cv_files_one_active").on(t.isActive).where(sql`${t.isActive} = true`),
  ]
).enableRLS();

export const contactSubmissions = pgTable(
  "contact_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    status: text("status").notNull().default("new"),
  },
  (t) => [check("contact_status", sql`${t.status} IN ('new', 'read', 'archived')`)]
).enableRLS();

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  storagePath: text("storage_path").notNull(),
  publicUrl: text("public_url").notNull(),
  altText: text("alt_text"),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  // Intrinsic size, read in the browser at upload and bounded in the upload
  // route. Nullable because rows uploaded before #90 have no value, and an
  // image with an unknown ratio still renders: callers fall back to a
  // hardcoded ratio. Recorded per design.md §10 so `next/image` can reserve
  // the right space without cropping every image to one shape.
  width: integer("width"),
  height: integer("height"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow().notNull(),
}).enableRLS();

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
}).enableRLS();

export const pageViews = pgTable(
  "page_views",
  {
    id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
    path: text("path").notNull(),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("page_views_path_time").on(t.path, t.viewedAt)]
).enableRLS();