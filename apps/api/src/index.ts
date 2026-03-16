import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { reviewsRouter } from './routes/reviews';
import { authRouter } from './routes/auth';
import { businessRouter } from './routes/business';

export type Env = {
  DB: D1Database;
  ANTHROPIC_API_KEY: string;
  JWT_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  ENVIRONMENT: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', logger());
app.use('*', cors({ origin: '*', allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));

app.get('/', (c) => c.json({ status: 'ok', service: 'ReplyRight API' }));

app.route('/auth', authRouter);
app.route('/business', businessRouter);
app.route('/reviews', reviewsRouter);

export default app;
