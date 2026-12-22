import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { env } from './config/env';
import { auth } from './lib/auth';
import apiRoutes from './routes';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler';
import { apiGlobalRateLimiter } from './shared/middleware/rateLimiter';

const app: Application = express();
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  next();
});

// Global CORS Middleware
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Better Auth Wildcard Route Handler (Express v5 requires named splat parameter)
app.all('/api/auth/*splat', toNodeHandler(auth));

// Body Parsing Middlewares (Mounted after Better Auth handler)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic Health Check Endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'SEIMS Backend API',
      timestamp: new Date().toISOString(),
    },
  });
});

// Central API Router (protected by global rate limiter)
app.use('/api', apiGlobalRateLimiter, apiRoutes);

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
