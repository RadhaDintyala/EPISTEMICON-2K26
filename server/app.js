import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import { rateLimit } from 'express-rate-limit';
import eventRoutes from './routes/events.js';
import participantRoutes from './routes/participants.js';
import questionRoutes from './routes/questions.js';
import submissionRoutes from './routes/submissions.js';
import violationRoutes from './routes/violations.js';
import adminRoutes from './routes/admin.js';
import { errorHandler } from './middleware/auth.js';
import { store } from './config/store.js';

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers compatible with AI Studio preview iframe and SPA assets
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Strict CORS: never use wildcard '*' on authenticated endpoints
  const configuredOrigins = (process.env.CORS_ORIGIN || '')
    .replace(/^CORS_ORIGIN\s*=\s*/i, '')
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, ''))
    .filter(Boolean);

  const originMatchers = configuredOrigins.map((pattern) => {
    if (!pattern.includes('*')) {
      return (origin) => origin === pattern;
    }
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-zA-Z0-9-]+');
    const regex = new RegExp(`^${escaped}$`);
    return (origin) => regex.test(origin);
  });

  // Also allow Vercel preview deployments for this project when the production Vercel origin is configured
  if (configuredOrigins.includes('https://aiorhuman-lime.vercel.app')) {
    const vercelPreviewRegex =
      /^https:\/\/aiorhuman-[a-z0-9-]+-dintyalaradhakalyani-8673s-projects\.vercel\.app$/;
    originMatchers.push((origin) => vercelPreviewRegex.test(origin));
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // same-origin / server-to-server
        if (configuredOrigins.length === 0) {
          // Allow same-origin or local preview origin dynamically
          return callback(null, true);
        }
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (originMatchers.some((matches) => matches(normalizedOrigin))) {
          return callback(null, true);
        }
        console.warn(`[CORS] Blocked origin "${origin}". Allowed: ${configuredOrigins.join(', ')}`);
        const err = new Error('Origin not allowed by CORS policy.');
        err.statusCode = 403;
        return callback(err);
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'],
    })
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));

  // Prevent NoSQL operator injection ($gt, $ne, etc.) and prototype pollution
  app.use(
    mongoSanitize({
      replaceWith: '_',
      onSanitize: ({ key }) => {
        console.warn(`[Security] Sanitized disallowed NoSQL key "${key}".`);
      },
    })
  );

  const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === '/health',
    message: {
      success: false,
      message: 'Too many requests from this IP. Please slow down and try again shortly.',
    },
  });

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication or registration attempts. Please try again in a few minutes.',
    },
  });

  const competitionWriteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Submission rate limit reached. Please wait a moment before retrying.',
    },
  });

  app.use('/api', apiRateLimiter);
  app.use('/api/admin/login', authRateLimiter);
  app.use('/api/admin/bootstrap', authRateLimiter);
  app.use('/api/participants/register', authRateLimiter);
  app.use('/api/submissions', competitionWriteLimiter);
  app.use('/api/violations', competitionWriteLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        storageMode: store.getStorageMode(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/events', eventRoutes);
  app.use('/api/participants', participantRoutes);
  app.use('/api/questions', questionRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api/violations', violationRoutes);
  app.use('/api/admin', adminRoutes);

  // Catch unmatched /api/* routes with consistent JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.',
    });
  });

  app.use(errorHandler);
  return app;
}
