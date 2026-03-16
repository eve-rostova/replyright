import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  googleAccessToken: text('google_access_token'),
  googleRefreshToken: text('google_refresh_token'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const businesses = sqliteTable('businesses', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  googleLocationId: text('google_location_id').notNull(),
  name: text('name').notNull(),
  category: text('category'),
  tonePreference: text('tone_preference').notNull().default('professional'),
  brandDescription: text('brand_description'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const reviews = sqliteTable('reviews', {
  id: text('id').primaryKey(),
  googleReviewId: text('google_review_id').notNull().unique(),
  businessId: text('business_id')
    .notNull()
    .references(() => businesses.id),
  authorName: text('author_name').notNull(),
  rating: integer('rating').notNull(),
  text: text('text').notNull(),
  publishedAt: integer('published_at', { mode: 'timestamp' }).notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | posted
  suggestedReply: text('suggested_reply'),
  finalReply: text('final_reply'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Inferred types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
