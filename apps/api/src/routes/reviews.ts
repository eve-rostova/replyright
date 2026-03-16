import Anthropic from '@anthropic-ai/sdk';
import { Hono } from 'hono';
import { createDb } from '../db';
import type { Env } from '../index';

export const reviewsRouter = new Hono<{ Bindings: Env }>();

const VALID_TONES = ['professional', 'friendly', 'apologetic'] as const;
type Tone = (typeof VALID_TONES)[number];

// GET /reviews — fetch pending reviews for the authenticated business
reviewsRouter.get('/', async (c) => {
  // TODO: decode JWT, look up business, poll Google Business Profile API
  // Returning mock data for now (demo mode)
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
        text: 'Amazing food and great ambience! Will definitely come back with family.',
        publishedAt: new Date().toISOString(),
        status: 'pending',
      },
    ],
  });
});

// POST /reviews/:id/generate — generate (or refine) an AI reply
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

  const toneInstructions: Record<Tone, string> = {
    professional: 'Polished, respectful, and business-appropriate.',
    friendly: 'Warm, personal, and inviting — like a message from a friend.',
    apologetic: 'Empathetic and sincere, especially for negative reviews.',
  };

  const systemPrompt = `You are a professional reply assistant for local businesses.
Write warm, human, on-brand replies to customer reviews.
${body.brandDescription ? `About this business: ${body.brandDescription}` : ''}
Tone: ${toneInstructions[tone]}
Rules:
- Keep replies under 100 words
- Be genuine, never robotic
- For negative reviews (1-3 stars): acknowledge the issue, apologise sincerely, offer to make it right
- For positive reviews (4-5 stars): thank sincerely, personalise if possible, invite them back
- Never use generic filler like "Your feedback is important to us" or "We strive for excellence"
- Do not use markdown or bullet points — plain text only
- Respond with ONLY the reply text, no preamble`;

  const userMessage = refinementNote
    ? `Review from ${authorName} (${rating} stars): "${reviewText}"\n\nPlease refine the reply with this instruction: ${refinementNote}`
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
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Anthropic');
    }
    reply = content.text.trim();
  } catch (err) {
    console.error('Anthropic API error:', err);
    return c.json({ error: 'AI generation failed', message: String(err) }, 502);
  }

  // TODO: persist suggestedReply to DB
  return c.json({ reply });
});

// POST /reviews/:id/approve — post approved reply to Google & update DB
reviewsRouter.post('/:id/approve', async (c) => {
  let body: {
    finalReply?: string;
    googleReviewName?: string;
    accessToken?: string;
  };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const { finalReply, googleReviewName, accessToken } = body;

  if (!finalReply || !googleReviewName || !accessToken) {
    return c.json(
      { error: 'Missing required fields: finalReply, googleReviewName, accessToken' },
      400
    );
  }

  let googleRes: Response;
  try {
    googleRes = await fetch(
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
  } catch (err) {
    console.error('Google API fetch error:', err);
    return c.json({ error: 'Failed to reach Google API', message: String(err) }, 502);
  }

  if (!googleRes.ok) {
    const errorText = await googleRes.text();
    console.error('Google API error:', errorText);
    return c.json({ error: 'Google API rejected the reply', message: errorText }, 400);
  }

  // TODO: update review status to 'posted' in DB
  return c.json({ success: true, postedAt: new Date().toISOString() });
});
