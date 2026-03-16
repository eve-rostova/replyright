import { Hono } from 'hono';
import { createDb } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';
import { sign } from 'hono/jwt';
import { Env } from '../index';

export const authRouter = new Hono<{ Bindings: Env }>();

// Step 1: Redirect user to Google OAuth consent screen
authRouter.get('/google', (c) => {
  const origin = new URL(c.req.url).origin;
  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: `${origin}/auth/google/callback`,
    response_type: 'code',
    scope: [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/business.manage',
    ].join(' '),
    access_type: 'offline',
    prompt: 'consent',
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

// Step 2: Exchange code for tokens, upsert user, return JWT
authRouter.get('/google/callback', async (c) => {
  const code = c.req.query('code');
  if (!code) return c.json({ error: 'Missing authorization code' }, 400);

  const origin = new URL(c.req.url).origin;

  // Exchange code for Google tokens
  let tokens: any;
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: c.env.GOOGLE_CLIENT_ID,
        client_secret: c.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    tokens = await tokenRes.json();
    if (!tokens.access_token) throw new Error('No access_token in response');
  } catch (err) {
    console.error('Token exchange error:', err);
    return c.json({ error: 'Failed to exchange code for tokens' }, 502);
  }

  // Fetch Google user info
  let googleUser: any;
  try {
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    googleUser = await userRes.json();
    if (!googleUser.email) throw new Error('No email returned');
  } catch (err) {
    console.error('User info error:', err);
    return c.json({ error: 'Failed to fetch Google user info' }, 502);
  }

  // Upsert user in D1
  const db = createDb(c.env.DB);
  const userId = crypto.randomUUID();

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, googleUser.email))
      .get();

    if (existing) {
      await db
        .update(users)
        .set({
          googleAccessToken: tokens.access_token,
          googleRefreshToken: tokens.refresh_token ?? existing.googleRefreshToken,
        })
        .where(eq(users.email, googleUser.email));
    } else {
      await db.insert(users).values({
        id: userId,
        email: googleUser.email,
        name: googleUser.name ?? googleUser.email,
        googleAccessToken: tokens.access_token,
        googleRefreshToken: tokens.refresh_token,
      });
    }
  } catch (err) {
    console.error('DB upsert error:', err);
    return c.json({ error: 'Failed to save user' }, 500);
  }

  // Issue app JWT
  const user = await db.select().from(users).where(eq(users.email, googleUser.email)).get();
  const jwt = await sign(
    { sub: user!.id, email: user!.email, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30 },
    c.env.JWT_SECRET
  );

  // Redirect to frontend with token
  return c.redirect(`${c.env.FRONTEND_URL ?? 'http://localhost:5173'}/onboarding?token=${jwt}`);
});
