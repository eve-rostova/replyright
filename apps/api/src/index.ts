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
  FRONTEND_URL: string;
  ENVIRONMENT: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', logger());
app.use(
  '*',
  cors({
    origin: ['http://localhost:5173', 'https://replyright.app'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

// Health check
app.get('/', (c) => c.json({ status: 'ok', service: 'replyright-api', version: '0.1.0' }));

app.route('/auth', authRouter);
app.route('/business', businessRouter);
app.route('/reviews', reviewsRouter);

export default app;
