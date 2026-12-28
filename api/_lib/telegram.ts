import { timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Flight, MarginOption } from '../../src/types/flight.js';
import {
  computeDeparturePlan,
  formatFlightDate,
  getRealNowMinutes,
} from '../../src/utils/timing.js';

export interface TelegramPreferences {
  travelMinutes: number;
  safetyMargin: MarginOption;
}

export function secureSecretEquals(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export function getDatabase() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(databaseUrl);
}

export async function reserveLiveSearch(chatId: number): Promise<boolean> {
  const sql = getDatabase();
  const rows = await sql`
    UPDATE telegram_users
    SET last_search_at = NOW()
    WHERE chat_id = ${chatId}
      AND (
        last_search_at IS NULL
        OR last_search_at <= NOW() - INTERVAL '5 seconds'
      )
    RETURNING chat_id
  `;
  return rows.length > 0;
}

export function parseFlightIata(input: string): string | null {
  const cleaned = input.trim().toUpperCase().replace(/\s+/g, '');
  return /^[A-Z0-9]{2,8}$/.test(cleaned) ? cleaned : null;
}

export function getReminderCheckDelay(minutesUntilDeparture: number): number {
  if (minutesUntilDeparture <= 60) return 5;
  if (minutesUntilDeparture <= 360) return 15;
  return 60;
}

export function shouldSendDepartureReminder(minutesUntilDeparture: number): boolean {
  return minutesUntilDeparture <= 10;
}

export function getFlightPlan(flight: Flight, preferences: TelegramPreferences) {
  const configuredFlight: Flight = {
    ...flight,
    travelMinutes: preferences.travelMinutes,
    safetyMargin: preferences.safetyMargin,
  };
  const nowMinutes = getRealNowMinutes(
    flight.destinationTimeZone ||
      (flight.destinationCode === 'LFW' ? 'Africa/Lome' : undefined)
  );
  return computeDeparturePlan(configuredFlight, nowMinutes, new Date());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFlight(value: unknown): value is Flight {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.flightNumber === 'string' &&
    typeof value.airline === 'string' &&
    typeof value.originCode === 'string' &&
    typeof value.destinationCode === 'string' &&
    typeof value.estimatedArrivalTime === 'string' &&
    typeof value.travelMinutes === 'number' &&
    typeof value.safetyMargin === 'number' &&
    ['on_time', 'delayed', 'landed', 'boarding', 'unknown'].includes(
      String(value.status)
    )
  );
}

function getApplicationOrigin(): string {
  const configuredUrl = process.env.TELEGRAM_APP_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const localPort = Number(process.env.PORT) || 3000;
  const rawUrl =
    configuredUrl ||
    (vercelUrl ? `https://${vercelUrl}` : `http://127.0.0.1:${localPort}`);
  const parsedUrl = new URL(rawUrl);
  if (
    parsedUrl.protocol !== 'https:' &&
    parsedUrl.hostname !== 'localhost' &&
    parsedUrl.hostname !== '127.0.0.1'
  ) {
    throw new Error('TELEGRAM_APP_URL must use HTTPS outside localhost.');
  }
  return parsedUrl.origin;
}

export async function searchFlight(
  flightIata: string
): Promise<{ flight: Flight | null; error?: string }> {
  const url = new URL('/api/flights/search', getApplicationOrigin());
  url.searchParams.set('flightIata', flightIata);

  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch {
    return { flight: null, error: 'Impossible de joindre le service de vols.' };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { flight: null, error: 'Réponse invalide du service de vols.' };
  }

  if (!isRecord(payload)) {
    return { flight: null, error: 'Réponse invalide du service de vols.' };
  }
  if (!response.ok || payload.source === 'error') {
    return {
      flight: null,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'La recherche de vol a échoué.',
    };
  }
  if (payload.source !== 'live') {
    return {
      flight: null,
      error: 'Les données en direct ne sont pas configurées.',
    };
  }
  if (!Array.isArray(payload.flights)) {
    return { flight: null, error: 'Réponse invalide du service de vols.' };
  }

  const flight = payload.flights.find(isFlight) ?? null;
  return { flight };
}

export async function sendTelegramMessage(chatId: number, text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN is not configured.');
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Telegram sendMessage failed with HTTP ${response.status}.`);
  }
}

export async function getPreferences(
  chatId: number
): Promise<TelegramPreferences> {
  const sql = getDatabase();
  await sql`INSERT INTO telegram_users (chat_id) VALUES (${chatId})
    ON CONFLICT (chat_id) DO NOTHING`;
  const rows = await sql`
    SELECT travel_minutes, safety_margin_minutes
    FROM telegram_users
    WHERE chat_id = ${chatId}
  `;
  const row = rows[0] as
    | { travel_minutes: number; safety_margin_minutes: number }
    | undefined;
  if (!row) {
    throw new Error('Telegram user preferences could not be loaded.');
  }
  const margin = Number(row.safety_margin_minutes);
  if (margin !== 10 && margin !== 15 && margin !== 30) {
    throw new Error('Stored Telegram safety margin is invalid.');
  }
  return {
    travelMinutes: Number(row.travel_minutes),
    safetyMargin: margin,
  };
}

export function formatFlightMessage(
  flight: Flight,
  preferences: TelegramPreferences
): string {
  const plan = getFlightPlan(flight, preferences);
  const status =
    flight.status === 'landed'
      ? 'Atterri'
      : flight.status === 'unknown'
        ? 'Non confirmé'
        : flight.status === 'delayed'
          ? flight.delayMinutes > 0
            ? `Retard : +${flight.delayMinutes} min`
            : 'Retard annoncé'
          : "À l'heure";
  const arrivalLabel =
    flight.status === 'landed'
      ? 'Arrivée réelle'
      : flight.arrivalTimeKind === 'scheduled'
        ? 'Arrivée prévue'
        : 'Arrivée estimée';
  const arrivalDate = formatFlightDate(
    flight.estimatedArrivalTimeIso,
    flight.destinationTimeZone
  );
  return [
    `✈️ ${flight.flightNumber} · ${flight.airline}`,
    `${flight.originCode} → ${flight.destinationCode} · ${flight.destinationCity}`,
    `État : ${status}`,
    `${arrivalLabel} : ${flight.estimatedArrivalTime}${arrivalDate ? ` · ${arrivalDate}` : ''} (${flight.destinationCode}${flight.destinationTimeZone ? ', heure locale' : ', heure API'})`,
    `Départ conseillé : ${plan.recommendedDepartureTime} (${plan.countdownLabel})`,
    `Trajet : ${preferences.travelMinutes} min · marge : ${preferences.safetyMargin} min`,
  ].join('\n');
}
