import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  formatFlightMessage,
  getDatabase,
  getFlightPlan,
  getPreferences,
  parseFlightIata,
  reserveLiveSearch,
  searchFlight,
  secureSecretEquals,
  sendTelegramMessage,
} from '../_lib/telegram.js';

interface TelegramRequest extends IncomingMessage {
  body?: unknown;
}

interface TelegramUpdate {
  message?: {
    chat?: { id?: number; type?: string };
    text?: string;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readUpdate(body: unknown): TelegramUpdate | null {
  let value = body;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  }
  if (!isRecord(value) || !isRecord(value.message)) return null;
  const message = value.message;
  if (!isRecord(message.chat)) return null;
  const chat = message.chat;
  if (typeof chat.id !== 'number' || typeof chat.type !== 'string') return null;
  return {
    message: {
      chat: { id: chat.id, type: chat.type },
      text: typeof message.text === 'string' ? message.text : undefined,
    },
  };
}

function getHeader(req: IncomingMessage, name: string): string {
  const header = req.headers[name];
  return Array.isArray(header) ? header[0] || '' : header || '';
}

async function replyWithFlight(
  chatId: number,
  flightIata: string,
  mode: 'lookup' | 'track'
): Promise<void> {
  const result = await searchFlight(flightIata);
  if (result.error) {
    await sendTelegramMessage(chatId, `Recherche impossible : ${result.error}`);
    return;
  }
  const flight = result.flight;
  if (!flight) {
    await sendTelegramMessage(
      chatId,
      `Aucun vol en direct trouvé pour ${flightIata}. Vérifie le numéro ou réessaie plus tard.`
    );
    return;
  }

  const preferences = await getPreferences(chatId);
  const details = formatFlightMessage(flight, preferences);
  if (mode === 'lookup') {
    await sendTelegramMessage(
      chatId,
      `${details}\n\nPour le rappel automatique : /suivre ${flightIata}`
    );
    return;
  }
  if (flight.status === 'landed') {
    await sendTelegramMessage(chatId, `${details}\n\nCe vol a déjà atterri.`);
    return;
  }

  const sql = getDatabase();
  const existing = await sql`
    SELECT 1 FROM telegram_tracked_flights
    WHERE chat_id = ${chatId} AND flight_iata = ${flightIata}
  `;
  if (existing.length === 0) {
    const countRows = await sql`
      SELECT COUNT(*)::int AS count
      FROM telegram_tracked_flights
      WHERE chat_id = ${chatId} AND reminder_sent_at IS NULL
    `;
    const trackedCount = Number(
      (countRows[0] as { count: number } | undefined)?.count ?? 0
    );
    if (trackedCount >= 3) {
      await sendTelegramMessage(
        chatId,
        'Tu peux suivre au maximum 3 vols à la fois pour limiter les appels à AviationStack.'
      );
      return;
    }
  }

  await sql`
    INSERT INTO telegram_tracked_flights
      (chat_id, flight_iata, next_check_at, reminder_sent_at)
    VALUES (${chatId}, ${flightIata}, NOW(), NULL)
    ON CONFLICT (chat_id, flight_iata)
    DO UPDATE SET next_check_at = NOW(), reminder_sent_at = NULL
  `;
  await sendTelegramMessage(
    chatId,
    `${details}\n\nVol suivi. Je t’enverrai un rappel quand l’heure conseillée approchera.`
  );
}

async function handleCommand(chatId: number, text: string): Promise<void> {
  const [rawCommand = '', ...args] = text.trim().split(/\s+/);
  const command = rawCommand.split('@')[0].toLowerCase();
  const sql = getDatabase();
  await sql`INSERT INTO telegram_users (chat_id) VALUES (${chatId})
    ON CONFLICT (chat_id) DO NOTHING`;

  if (command === '/start' || command === '/help') {
    await sendTelegramMessage(
      chatId,
      [
        'Bienvenue sur Touchdown ✈️',
        'Recherche les vols et calcule quand partir pour les accueillir.',
        '',
        '/vol AF123 — rechercher un vol et calculer le départ conseillé',
        '/heure AF123 — recalculer l’heure conseillée',
        '/suivre AF123 — activer un rappel automatique',
        '/mesvols — voir tes vols suivis',
        '/arreter AF123 — arrêter le suivi',
        '/trajet 35 15 — régler trajet (minutes) et marge (10, 15 ou 30)',
      ].join('\n')
    );
    return;
  }

  if (command === '/trajet') {
    const preferences = await getPreferences(chatId);
    const travelMinutes = args[0] === undefined ? preferences.travelMinutes : Number(args[0]);
    const margin =
      args[1] === undefined ? preferences.safetyMargin : Number(args[1]);
    if (
      !Number.isInteger(travelMinutes) ||
      travelMinutes < 5 ||
      travelMinutes > 300 ||
      (margin !== 10 && margin !== 15 && margin !== 30)
    ) {
      await sendTelegramMessage(
        chatId,
        'Format : /trajet 35 15. Le trajet doit être entre 5 et 300 minutes; la marge doit être 10, 15 ou 30.'
      );
      return;
    }
    await sql`
      UPDATE telegram_users
      SET travel_minutes = ${travelMinutes}, safety_margin_minutes = ${margin}
      WHERE chat_id = ${chatId}
    `;
    await sendTelegramMessage(
      chatId,
      `Réglages enregistrés : trajet ${travelMinutes} min, marge ${margin} min.`
    );
    return;
  }

  if (command === '/vol' || command === '/heure' || command === '/suivre') {
    const flightIata = parseFlightIata(args[0] || '');
    if (!flightIata) {
      await sendTelegramMessage(
        chatId,
        `Indique un numéro de vol, par exemple : ${command} AF123`
      );
      return;
    }
    if (!(await reserveLiveSearch(chatId))) {
      await sendTelegramMessage(chatId, 'Patiente quelques secondes avant une nouvelle recherche.');
      return;
    }
    await replyWithFlight(chatId, flightIata, command === '/suivre' ? 'track' : 'lookup');
    return;
  }

  if (command === '/mesvols') {
    const rows = await sql`
      SELECT flight_iata
      FROM telegram_tracked_flights
      WHERE chat_id = ${chatId} AND reminder_sent_at IS NULL
      ORDER BY created_at
    `;
    const flights = rows as Array<{ flight_iata: string }>;
    if (flights.length === 0) {
      await sendTelegramMessage(
        chatId,
        'Aucun vol suivi pour le moment. Utilise /suivre AF123 pour en ajouter un.'
      );
      return;
    }
    if (!(await reserveLiveSearch(chatId))) {
      await sendTelegramMessage(chatId, 'Patiente quelques secondes avant une nouvelle recherche.');
      return;
    }
    const results = await Promise.all(
      flights.map(async ({ flight_iata: flightIata }) => {
        const result = await searchFlight(flightIata);
        if (result.error) return `${flightIata} : recherche impossible.`;
        if (!result.flight) return `${flightIata} : aucun résultat en direct.`;
        const preferences = await getPreferences(chatId);
        const plan = getFlightPlan(result.flight, preferences);
        return `${result.flight.flightNumber} → ${result.flight.destinationCode} · départ conseillé ${plan.recommendedDepartureTime}`;
      })
    );
    await sendTelegramMessage(chatId, `Tes vols suivis :\n${results.join('\n')}`);
    return;
  }

  if (command === '/arreter') {
    const flightIata = parseFlightIata(args[0] || '');
    if (!flightIata) {
      await sendTelegramMessage(chatId, 'Format : /arreter AF123');
      return;
    }
    const deleted = await sql`
      DELETE FROM telegram_tracked_flights
      WHERE chat_id = ${chatId} AND flight_iata = ${flightIata}
      RETURNING flight_iata
    `;
    await sendTelegramMessage(
      chatId,
      deleted.length > 0
        ? `Le suivi de ${flightIata} est arrêté.`
        : `${flightIata} n’était pas dans tes vols suivis.`
    );
    return;
  }

  await sendTelegramMessage(chatId, 'Commande inconnue. Envoie /help pour voir les commandes.');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end('Method not allowed');
    return;
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const receivedSecret = getHeader(req, 'x-telegram-bot-api-secret-token');
  if (!expectedSecret || !secureSecretEquals(expectedSecret, receivedSecret)) {
    res.statusCode = 401;
    res.end('Unauthorized');
    return;
  }

  const update = readUpdate((req as TelegramRequest).body);
  const chat = update?.message?.chat;
  const text = update?.message?.text;
  if (!chat || typeof chat.id !== 'number' || !Number.isFinite(chat.id) || !text) {
    res.statusCode = 200;
    res.end('ok');
    return;
  }

  try {
    if (chat.type !== 'private') {
      await sendTelegramMessage(chat.id, 'Pour protéger tes préférences, utilise Touchdown en conversation privée.');
    } else {
      await handleCommand(chat.id, text);
    }
    res.statusCode = 200;
    res.end('ok');
  } catch (error) {
    console.error(
      'Telegram webhook processing failed:',
      error instanceof Error ? error.name : 'Unknown error'
    );
    res.statusCode = 500;
    res.end('Webhook processing failed');
  }
}
