import { Hono } from 'hono';
import { Env } from '../index';

export const businessRouter = new Hono<{ Bindings: Env }>();

// GET /business/locations — list Google Business Profile locations for authed user
businessRouter.get('/locations', async (c) => {
  // TODO: Use stored Google access token from JWT/session
  const accessToken = c.req.header('X-Google-Token');
  if (!accessToken) return c.json({ error: 'Unauthorized' }, 401);

  const res = await fetch(
    'https://mybusinessaccountmanagement.googleapis.com/v1/accounts',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json();
  return c.json(data);
});

// POST /business — save selected business location
businessRouter.post('/', async (c) => {
  const body = await c.req.json();
  // TODO: Save to D1
  return c.json({ success: true, business: body });
});
