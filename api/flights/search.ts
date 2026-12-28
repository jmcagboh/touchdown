import type { IncomingMessage, ServerResponse } from 'http';
import {
  mapAviationStackFlights,
  type AviationStackFlight,
} from '../_lib/aviationstack.js';

const AVIATIONSTACK_BASE_URL = 'https://api.aviationstack.com/v1/flights';

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function sanitizeFlightIata(value: string | null): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{2,8}$/.test(cleaned)) return null;
  return cleaned;
}

function sanitizeAirportIata(value: string | null): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(cleaned)) return null;
  return cleaned;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const rawKey = process.env.AVIATIONSTACK_API_KEY?.trim() || '';
  const apiKey = rawKey.replace(/^["']|["']$/g, '').trim();
  if (!apiKey) {
    sendJson(res, 200, {
      configured: false,
      source: 'simulated',
      flights: [],
    });
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const flightIata = sanitizeFlightIata(requestUrl.searchParams.get('flightIata'));
  const arrIata = sanitizeAirportIata(requestUrl.searchParams.get('arrIata'));

  if (!flightIata && !arrIata) {
    sendJson(res, 400, {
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
      sendJson(res, 502, {
        configured: true,
        source: 'error',
        error: msg,
        flights: [],
      });
      return;
    }

    const flights = mapAviationStackFlights(payload.data || []);
    sendJson(res, 200, {
      configured: true,
      source: 'live',
      flights,
    });
  } catch {
    sendJson(res, 502, {
      configured: true,
      source: 'error',
      error: 'Impossible de joindre AviationStack pour le moment.',
      flights: [],
    });
  }
}
