import type { IncomingMessage, ServerResponse } from 'http';

const AVIATIONSTACK_BASE_URL = 'https://api.aviationstack.com/v1/flights';

interface AviationStackFlight {
  flight_status?: string;
  departure?: {
    airport?: string;
    timezone?: string;
    iata?: string;
    scheduled?: string;
    estimated?: string;
    actual?: string;
    terminal?: string;
    gate?: string;
    delay?: number | null;
  };
  arrival?: {
    airport?: string;
    timezone?: string;
    iata?: string;
    scheduled?: string;
    estimated?: string;
    actual?: string;
    terminal?: string;
    gate?: string;
    baggage?: string;
    delay?: number | null;
  };
  airline?: {
    name?: string;
    iata?: string;
  };
  flight?: {
    number?: string;
    iata?: string;
  };
  aircraft?: {
    iata?: string;
    icao?: string;
  };
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function formatIsoTimeHHMM(isoString?: string, timeZone?: string): string {
  if (!isoString) return '00:00';
  const date = new Date(isoString);
  if (!Number.isNaN(date.getTime()) && timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(date);
      const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
      const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
      return `${hour}:${minute}`;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : '00:00';
}

function computeProgressPercent(
  status: string,
  depIso?: string,
  arrIso?: string
): number {
  if (status === 'landed') return 100;
  if (status === 'scheduled') return 12;
  if (!depIso || !arrIso) return 55;
  const dep = new Date(depIso).getTime();
  const arr = new Date(arrIso).getTime();
  const now = Date.now();
  if (Number.isNaN(dep) || Number.isNaN(arr) || arr <= dep) return 55;
  const ratio = ((now - dep) / (arr - dep)) * 100;
  return Math.max(8, Math.min(96, Math.round(ratio)));
}

function mapAviationStackFlight(raw: AviationStackFlight) {
  const rawIata = raw.flight?.iata || `${raw.airline?.iata || ''}${raw.flight?.number || ''}`;
  const formattedCode = rawIata.replace(/^([A-Z0-9]{2})(\d+)/i, '$1 $2').toUpperCase();
  const statusRaw = (raw.flight_status || '').toLowerCase();
  const delayMins = Math.max(0, Number(raw.arrival?.delay ?? 0) || 0);

  let mappedStatus: 'on_time' | 'delayed' | 'landed' | 'boarding' = 'on_time';
  if (statusRaw === 'landed') {
    mappedStatus = 'landed';
  } else if (delayMins >= 5) {
    mappedStatus = 'delayed';
  }

  const destCode = (raw.arrival?.iata || 'LFW').toUpperCase();
  const depIso = raw.departure?.actual || raw.departure?.estimated || raw.departure?.scheduled;
  const arrSchedIso = raw.arrival?.scheduled;
  const arrEstIso = raw.arrival?.actual || raw.arrival?.estimated || raw.arrival?.scheduled;

  return {
    id: `live-${rawIata.toLowerCase().replace(/[^a-z0-9]/g, '') || Date.now()}`,
    flightNumber: formattedCode || 'VOL',
    airline: raw.airline?.name || 'Compagnie aérienne',
    originCode: (raw.departure?.iata || 'MAD').toUpperCase(),
    originCity: raw.departure?.airport || raw.departure?.iata || 'Origine',
    destinationCode: destCode,
    destinationCity:
      raw.arrival?.airport || (destCode === 'LFW' ? 'Lomé' : destCode),
    destinationTimeZone: raw.arrival?.timezone,
    terminal: raw.arrival?.terminal || '1',
    gate: raw.arrival?.gate ? `Porte ${raw.arrival.gate}` : 'Porte à venir',
    baggageClaim: raw.arrival?.baggage ? `Tapis ${raw.arrival.baggage}` : 'Tapis à venir',
    aircraft: raw.aircraft?.iata || 'Appareil commercial',
    departureTime: formatIsoTimeHHMM(depIso, raw.departure?.timezone),
    scheduledArrivalTime: formatIsoTimeHHMM(arrSchedIso, raw.arrival?.timezone),
    estimatedArrivalTime: formatIsoTimeHHMM(arrEstIso, raw.arrival?.timezone),
    delayMinutes: delayMins,
    status: mappedStatus,
    progressPercent: computeProgressPercent(statusRaw, depIso, arrEstIso),
    travelMinutes: 35,
    transportMode: 'car' as const,
    safetyMargin: 15 as const,
    lastUpdatedMinutesAgo: 0,
  };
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

    const flights = (payload.data || []).map(mapAviationStackFlight);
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
