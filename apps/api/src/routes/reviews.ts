import { Hono } from 'hono';
import Anthropic from '@anthropic-ai/sdk';
import { Env } from '../index';

export const reviewsRouter = new Hono<{ Bindings: Env }>();

// GET /reviews — fetch pending reviews from Google + DB
reviewsRouter.get('/', async (c) => {
  // TODO: Poll Google Business Profile API for new reviews
  // For now return mock data
  return c.json({
    reviews: [
      {
        id: '1',
        authorName: 'Ravi Kumar',
        rating: 2,
        text: 'Food was cold and service was slow. Very disappointing for a Saturday evening.',
        publishedAt: new Date().toISOString(),
        status: 'pending',
      },
      {
        id: '2',
        authorName: 'Priya S',
        rating: 5,
        text: 'Amazing food and great ambience! Will definitely come back.',
        publishedAt: new Date().toISOString(),
        status: 'pending',
      },
    ],
  });
});

// POST /reviews/:id/generate — generate AI reply (with optional refinement note)
reviewsRouter.post('/:id/generate', async (c) => {
  const { id } = c.req.param();
  const { reviewText, authorName, rating, tonePreference, brandDescription, refinementNote } =
    await c.req.json();

  const client = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });

  const systemPrompt = `You are a professional reply assistant for local businesses.
Your job is to write warm, human, on-brand replies to customer reviews.
${brandDescription ? `About this business: ${brandDescription}` : ''}
Tone: ${tonePreference || 'professional and friendly'}.
Rules:
- Keep replies under 100 words
- Be genuine, not robotic
- For negative reviews: acknowledge, apologise, offer resolution
- For positive reviews: thank sincerely, invite them back
- Never use generic filler like "Your feedback is important to us"`;

  const userPrompt = refinementNote
    ? `Here is the review from ${authorName} (${rating} stars):\n"${reviewText}"\n\nPlease refine the previous reply with this feedback: ${refinementNote}`
    : `Write a reply to this review from ${authorName} (${rating} stars):\n"${reviewText}"`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 300,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const reply = (message.content[0] as any).text;

  // TODO: Save suggestedReply to DB
  return c.json({ reply });
});

// POST /reviews/:id/approve — post approved reply to Google
reviewsRouter.post('/:id/approve', async (c) => {
  const { id } = c.req.param();
  const { finalReply, googleReviewName, accessToken } = await c.req.json();

  // Post reply via Google Business Profile API
  const res = await fetch(
    `https://mybusiness.googleapis.com/v4/${googleReviewName}/reply`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ comment: finalReply }),
    }
  );

  if (!res.ok) {
    return c.json({ success: false, error: await res.text() }, 400);
  }

  // TODO: Update review status to 'posted' in DB
  return c.json({ success: true, postedAt: new Date().toISOString() });
});
