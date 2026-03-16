import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { createDb } from '../db';
import { businesses, users } from '../db/schema';
import { listAccounts, listLocations } from '../lib/google';
import type { Env } from '../index';

export const businessRouter = new Hono<{ Bindings: Env }>();

// GET /business/locations — list all Google Business locations for the authed user
// Query: userId (replace with JWT middleware in follow-up)
businessRouter.get('/locations', async (c) => {
  const userId = c.req.query('userId');
  if (!userId) return c.json({ error: 'Missing userId' }, 400);

  const db = createDb(c.env.DB);
  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user?.googleAccessToken) {
    return c.json({ error: 'Google account not connected' }, 401);
  }

  try {
    const accounts = await listAccounts(user.googleAccessToken);
    const locationResults = await Promise.all(
      accounts.map(async (account: any) => {
        const locs = await listLocations(account.name, user.googleAccessToken!);
        return locs.map((loc: any) => ({
          locationId: loc.name,
          displayName: loc.title ?? loc.name,
          address: loc.storefrontAddress?.addressLines?.join(', '),
          category: loc.primaryCategory?.displayName,
        }));
      })
    );
    return c.json({ locations: locationResults.flat() });
  } catch (err) {
    console.error('Google locations error:', err);
    return c.json({ error: 'Failed to fetch locations', message: String(err) }, 502);
  }
});

// POST /business — save selected location + preferences
businessRouter.post('/', async (c) => {
  let body: {
    userId?: string;
    googleLocationId?: string;
    name?: string;
    category?: string;
    tonePreference?: string;
    brandDescription?: string;
  };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const { userId, googleLocationId, name } = body;
  if (!userId || !googleLocationId || !name) {
    return c.json({ error: 'Missing required fields: userId, googleLocationId, name' }, 400);
  }

  const validTones = ['professional', 'friendly', 'apologetic'];
  if (body.tonePreference && !validTones.includes(body.tonePreference)) {
    return c.json({ error: `tonePreference must be one of: ${validTones.join(', ')}` }, 400);
  }

  const db = createDb(c.env.DB);

  // Check if this location is already set up
  const existing = await db
    .select()
    .from(businesses)
    .where(eq(businesses.googleLocationId, googleLocationId))
    .get();

  if (existing) {
    // Update preferences
    await db
      .update(businesses)
      .set({
        tonePreference: body.tonePreference ?? existing.tonePreference,
        brandDescription: body.brandDescription ?? existing.brandDescription,
      })
      .where(eq(businesses.id, existing.id));
    const updated = await db.select().from(businesses).where(eq(businesses.id, existing.id)).get();
    return c.json({ business: updated });
  }

  const newBusiness = {
    id: crypto.randomUUID(),
    userId,
    googleLocationId,
    name,
    category: body.category,
    tonePreference: body.tonePreference ?? 'professional',
    brandDescription: body.brandDescription,
    createdAt: new Date(),
  };

  await db.insert(businesses).values(newBusiness);
  return c.json({ business: newBusiness }, 201);
});

// GET /business/:id — get business details
businessRouter.get('/:id', async (c) => {
  const db = createDb(c.env.DB);
  const business = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, c.req.param('id')))
    .get();

  if (!business) return c.json({ error: 'Business not found' }, 404);
  return c.json({ business });
});
