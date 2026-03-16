import Anthropic from '@anthropic-ai/sdk';
import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { createDb } from '../db';
import { reviews, businesses, users } from '../db/schema';
import { fetchReviews, postReply, starRatingToNumber } from '../lib/google';
import type { Env } from '../index';

export const reviewsRouter = new Hono<{ Bindings: Env }>();

const VALID_TONES = ['professional', 'friendly', 'apologetic'] as const;
type Tone = (typeof VALID_TONES)[number];

const TONE_INSTRUCTIONS: Record<Tone, string> = {
  professional: 'Polished, respectful, and business-appropriate.',
  friendly: 'Warm, personal, and inviting — like a message from a friend.',
  apologetic: 'Empathetic and sincere, especially for negative reviews.',
};

// ─── GET /reviews — sync + return pending reviews ─────────────────────────────

reviewsRouter.get('/', async (c) => {
  // TODO: decode JWT from Authorization header to get userId
  // For now accepts businessId as query param (replace with JWT middleware)
  const businessId = c.req.query('businessId');
  if (!businessId) return c.json({ error: 'Missing businessId' }, 400);

  const db = createDb(c.env.DB);

  // Load business + user access token
  const business = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .get();
  if (!business) return c.json({ error: 'Business not found' }, 404);

  const user = await db.select().from(users).where(eq(users.id, business.userId)).get();
  if (!user?.googleAccessToken) return c.json({ error: 'Google account not connected' }, 401);

  // Sync new reviews from Google
  try {
    const { reviews: googleReviews } = await fetchReviews(
      business.googleLocationId,
      user.googleAccessToken
    );

    for (const gr of googleReviews) {
      // Skip already-replied reviews
      if (gr.reviewReply) continue;

      const existing = await db
        .select()
        .from(reviews)
        .where(eq(reviews.googleReviewId, gr.reviewId))
        .get();

      if (!existing) {
        await db.insert(reviews).values({
          id: crypto.randomUUID(),
          googleReviewId: gr.reviewId,
          businessId,
          authorName: gr.reviewer.displayName,
          rating: starRatingToNumber(gr.starRating),
          text: gr.comment ?? '(No text)',
          publishedAt: new Date(gr.createTime),
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }
  } catch (err) {
    console.error('Google sync error:', err);
    // Don't fail — return what we have in DB
  }

  // Return all pending reviews for this business
  const pending = await db
    .select()
    .from(reviews)
    .where(eq(reviews.businessId, businessId));

  return c.json({ reviews: pending });
});

// ─── POST /reviews/:id/generate ───────────────────────────────────────────────

reviewsRouter.post('/:id/generate', async (c) => {
  let body: {
    reviewText?: string;
    authorName?: string;
    rating?: number;
    tonePreference?: string;
    brandDescription?: string;
    refinementNote?: string;
  };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const { reviewText, authorName, rating, refinementNote } = body;

  if (!reviewText || !authorName || rating === undefined) {
    return c.json({ error: 'Missing required fields: reviewText, authorName, rating' }, 400);
  }
  if (rating < 1 || rating > 5) {
    return c.json({ error: 'rating must be between 1 and 5' }, 400);
  }

  const tone: Tone = VALID_TONES.includes(body.tonePreference as Tone)
    ? (body.tonePreference as Tone)
    : 'professional';

  const systemPrompt = `You are a professional reply assistant for local businesses.
Write warm, human, on-brand replies to customer reviews.
${body.brandDescription ? `About this business: ${body.brandDescription}` : ''}
Tone: ${TONE_INSTRUCTIONS[tone]}
Rules:
- Keep replies under 100 words
- Be genuine, never robotic
- For negative reviews (1-3 stars): acknowledge the issue, apologise sincerely, offer to make it right
- For positive reviews (4-5 stars): thank sincerely, personalise if possible, invite them back
- Never use filler like "Your feedback is important to us" or "We strive for excellence"
- Plain text only — no markdown, no bullet points
- Respond with ONLY the reply text, no preamble`;

  const userMessage = refinementNote
    ? `Review from ${authorName} (${rating} stars): "${reviewText}"\n\nRefine the reply with this instruction: ${refinementNote}`
    : `Write a reply to this review from ${authorName} (${rating} stars): "${reviewText}"`;

  const anthropic = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });

  let reply: string;
  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 300,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    });
    const content = message.content[0];
    if (content.type !== 'text') throw new Error('Unexpected Anthropic response type');
    reply = content.text.trim();
  } catch (err) {
    console.error('Anthropic error:', err);
    return c.json({ error: 'AI generation failed', message: String(err) }, 502);
  }

  // Persist suggested reply to DB
  try {
    const db = createDb(c.env.DB);
    await db
      .update(reviews)
      .set({ suggestedReply: reply, updatedAt: new Date() })
      .where(eq(reviews.id, c.req.param('id')));
  } catch (err) {
    console.error('DB update error:', err);
    // Non-fatal — still return the reply
  }

  return c.json({ reply });
});

// ─── POST /reviews/:id/approve ────────────────────────────────────────────────

reviewsRouter.post('/:id/approve', async (c) => {
  let body: { finalReply?: string };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  if (!body.finalReply) {
    return c.json({ error: 'Missing required field: finalReply' }, 400);
  }

  const db = createDb(c.env.DB);
  const review = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, c.req.param('id')))
    .get();

  if (!review) return c.json({ error: 'Review not found' }, 404);

  const business = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, review.businessId))
    .get();

  const user = business
    ? await db.select().from(users).where(eq(users.id, business.userId)).get()
    : null;

  if (!user?.googleAccessToken) {
    return c.json({ error: 'Google account not connected' }, 401);
  }

  try {
    await postReply(review.googleReviewId, body.finalReply, user.googleAccessToken);
  } catch (err) {
    console.error('Google postReply error:', err);
    return c.json({ error: 'Failed to post reply to Google', message: String(err) }, 502);
  }

  await db
    .update(reviews)
    .set({ status: 'posted', finalReply: body.finalReply, updatedAt: new Date() })
    .where(eq(reviews.id, review.id));

  return c.json({ success: true, postedAt: new Date().toISOString() });
});
