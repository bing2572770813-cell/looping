import fs from 'node:fs';
import path from 'node:path';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  computeSummaryStats,
  filterAndSortLoops,
  getLocalIsoDate,
} from '../src/shared/streaks.js';
import {
  isValidId,
  isValidIsoDate,
  parseFilterQuery,
  validateCreateLoopInput,
  validateUpdateLoopInput,
} from '../src/shared/validation.js';
import type { LoopStore } from './store.js';

export interface CreateAppOptions {
  store: LoopStore;
  staticDir?: string;
}

export function createApp({ store, staticDir }: CreateAppOptions): Express {
  const app = express();

  app.disable('x-powered-by');

  // Security headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  // Catch malformed JSON payloads cleanly
  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as { status?: number }).status === 400
      ) {
        res.status(400).json({ error: 'Invalid JSON payload.' });
        return;
      }
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large'
      ) {
        res.status(413).json({ error: 'Payload too large.' });
        return;
      }
      next(err);
    },
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/loops', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = parseFilterQuery(req.query as Record<string, unknown>);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }

      const referenceDate = parsed.value.date ?? getLocalIsoDate();
      const allLoops = await store.list();
      const stats = computeSummaryStats(allLoops, referenceDate);
      const loops = filterAndSortLoops(allLoops, parsed.value, referenceDate);

      res.json({ loops, stats, referenceDate });
    } catch (err) {
      next(err);
    }
  });

  app.get(
    '/api/loops/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { id } = req.params;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid loop ID.' });
          return;
        }
        const loop = await store.getById(id);
        if (!loop) {
          res.status(404).json({ error: 'Loop not found.' });
          return;
        }
        res.json({ loop });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post('/api/loops', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = validateCreateLoopInput(req.body);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const loop = await store.create(validated.value);
      res.status(201).json({ loop });
    } catch (err) {
      next(err);
    }
  });

  app.patch(
    '/api/loops/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { id } = req.params;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid loop ID.' });
          return;
        }
        const validated = validateUpdateLoopInput(req.body);
        if (!validated.ok) {
          res.status(400).json({ error: validated.error });
          return;
        }

        const updated = await store.update(id, validated.value);
        if (!updated) {
          res.status(404).json({ error: 'Loop not found.' });
          return;
        }
        res.json({ loop: updated });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/loops/:id/toggle',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { id } = req.params;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid loop ID.' });
          return;
        }

        let referenceDate = getLocalIsoDate();
        if (req.body && typeof req.body === 'object' && 'date' in req.body) {
          const rawDate = (req.body as { date?: unknown }).date;
          if (rawDate !== undefined) {
            if (!isValidIsoDate(rawDate)) {
              res
                .status(400)
                .json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
              return;
            }
            referenceDate = rawDate;
          }
        }

        const result = await store.toggleCheckIn(id, referenceDate);
        if (!result) {
          res.status(404).json({ error: 'Loop not found.' });
          return;
        }

        res.json({
          loop: result.loop,
          completed: result.completed,
          referenceDate,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.delete(
    '/api/loops/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { id } = req.params;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid loop ID.' });
          return;
        }

        const deleted = await store.delete(id);
        if (!deleted) {
          res.status(404).json({ error: 'Loop not found.' });
          return;
        }
        res.json({ deleted: true, id });
      } catch (err) {
        next(err);
      }
    },
  );

  // Unknown API route handler
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Serve built frontend static assets if present
  if (staticDir && fs.existsSync(staticDir)) {
    const resolvedStaticDir = path.resolve(staticDir);
    app.use(express.static(resolvedStaticDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(resolvedStaticDir, 'index.html'));
    });
  }

  // Centralized error handler (never leaks internals or stack traces)
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (process.env.NODE_ENV !== 'test') {
        console.error('[looping-server] Unhandled error:', err);
      }
      res.status(500).json({ error: 'Internal server error.' });
    },
  );

  return app;
}
