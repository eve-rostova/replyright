import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  googleAccessToken: text('google_access_token'),
  googleRefreshToken: text('google_refresh_token'),
  createdAt: text('created_at').notNull(),
});

export const businesses = sqliteTable('businesses', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  googleLocationId: text('google_location_id').notNull(),
  name: text('name').notNull(),
  category: text('category'),
  tonePreference: text('tone_preference').notNull().default('professional'),
  brandDescription: text('brand_description'),
  createdAt: text('created_at').notNull(),
});

export const reviews = sqliteTable('reviews', {
  id: text('id').primaryKey(),
  googleReviewId: text('google_review_id').notNull().unique(),
  businessId: text('business_id').notNull().references(() => businesses.id),
  authorName: text('author_name').notNull(),
  rating: integer('rating').notNull(),
  text: text('text').notNull(),
  publishedAt: text('published_at').notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | posted
  suggestedReply: text('suggested_reply'),
  finalReply: text('final_reply'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
