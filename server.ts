import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  mapAviationStackFlights,
  type AviationStackFlight,
} from './api/_lib/aviationstack.js';
import telegramWebhook from './api/telegram/webhook';
import telegramReminders from './api/telegram/reminders';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const AVIATIONSTACK_BASE_URL = 'https://api.aviationstack.com/v1/flights';

function sanitizeFlightIata(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{2,8}$/.test(cleaned)) return null;
  return cleaned;
}

function sanitizeAirportIata(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(cleaned)) return null;
  return cleaned;
}

async function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aviationStackConfigured: Boolean(process.env.AVIATIONSTACK_API_KEY?.trim()),
    });
  });

  app.post('/api/telegram/webhook', telegramWebhook);
  app.post('/api/telegram/reminders', telegramReminders);

  app.get('/api/flights/search', async (req: Request, res: Response) => {
    const rawKey = process.env.AVIATIONSTACK_API_KEY?.trim() || '';
    const apiKey = rawKey.replace(/^["']|["']$/g, '').trim();
    if (!apiKey) {
      res.json({
        configured: false,
        source: 'simulated',
        flights: [],
      });
      return;
    }

    const flightIata = sanitizeFlightIata(req.query.flightIata);
    const arrIata = sanitizeAirportIata(req.query.arrIata);

    if (!flightIata && !arrIata) {
      res.status(400).json({
        error: 'Paramètre flightIata ou arrIata valide requis.',
      });
      return;
    }

    try {
      const params = new URLSearchParams({
        access_key: apiKey,
        limit: '10',
      });
      if (flightIata) params.set('flight_iata', flightIata);
      if (arrIata) params.set('arr_iata', arrIata);

      const upstream = await fetch(`${AVIATIONSTACK_BASE_URL}?${params.toString()}`, {
        signal: AbortSignal.timeout(8000),
      });

      const payload = (await upstream.json().catch(() => ({}))) as {
        data?: AviationStackFlight[];
        error?: { code?: string; message?: string };
      };

      if (!upstream.ok || payload.error) {
        const msg =
          payload.error?.message ||
          payload.error?.code ||
          `Erreur AviationStack (${upstream.status})`;
        res.status(502).json({
          configured: true,
          source: 'error',
          error: msg,
          flights: [],
        });
        return;
      }

      const flights = mapAviationStackFlights(payload.data || []);
      res.json({
        configured: true,
        source: 'live',
        flights,
      });
    } catch {
      res.status(502).json({
        configured: true,
        source: 'error',
        error: 'Impossible de joindre AviationStack pour le moment.',
        flights: [],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Touchdown server listening on http://localhost:${PORT}`);
  });
}

createServer();
