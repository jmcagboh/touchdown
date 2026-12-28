import type { IncomingMessage, ServerResponse } from 'node:http';
import type { MarginOption } from '../../src/types/flight';
import {
  getReminderCheckDelay,
  getDatabase,
  getFlightPlan,
  parseFlightIata,
  searchFlight,
  secureSecretEquals,
  shouldSendDepartureReminder,
  sendTelegramMessage,
} from '../_lib/telegram.js';

interface DueReminderRow {
  chat_id: number | string;
  flight_iata: string;
  travel_minutes: number;
  safety_margin_minutes: number;
}

function getAuthorization(req: IncomingMessage): string {
  const value = req.headers.authorization;
  const header = Array.isArray(value) ? value[0] || '' : value || '';
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function setNextCheck(
  chatId: number,
  flightIata: string,
  minutes: number
): Promise<void> {
  const sql = getDatabase();
  await sql`
    UPDATE telegram_tracked_flights
    SET next_check_at = NOW() + (${minutes} * INTERVAL '1 minute')
    WHERE chat_id = ${chatId}
      AND flight_iata = ${flightIata}
      AND reminder_sent_at IS NULL
  `;
}

async function processReminder(row: DueReminderRow): Promise<boolean> {
  const chatId = Number(row.chat_id);
  const flightIata = parseFlightIata(row.flight_iata);
  if (!Number.isSafeInteger(chatId) || !flightIata) {
    throw new Error('Stored Telegram reminder data is invalid.');
  }

  const result = await searchFlight(flightIata);
  if (result.error) {
    throw new Error('Live flight lookup failed.');
  }
  if (!result.flight || result.flight.status === 'landed') {
    const sql = getDatabase();
    await sql`
      DELETE FROM telegram_tracked_flights
      WHERE chat_id = ${chatId} AND flight_iata = ${flightIata}
    `;
    return false;
  }

  const margin = Number(row.safety_margin_minutes);
  const safetyMargin: MarginOption | null =
    margin === 10 ? 10 : margin === 15 ? 15 : margin === 30 ? 30 : null;
  if (safetyMargin === null) {
    throw new Error('Stored Telegram safety margin is invalid.');
  }
  const preferences = {
    travelMinutes: Number(row.travel_minutes),
    safetyMargin,
  };
  const plan = getFlightPlan(result.flight, preferences);
  const sql = getDatabase();
  if (plan.recommendedDepartureTime === '—') {
    await setNextCheck(chatId, flightIata, 15);
    return false;
  }
  if (shouldSendDepartureReminder(plan.minutesUntilDeparture)) {
    const lateNotice =
      plan.minutesUntilDeparture <= 0
        ? 'L’heure conseillée est passée : pars dès que possible.'
        : 'Il est bientôt temps de partir.';
    await sendTelegramMessage(
      chatId,
      [
        `⏰ Rappel Touchdown · ${result.flight.flightNumber}`,
        `${result.flight.originCode} → ${result.flight.destinationCode}`,
        `Départ conseillé : ${plan.recommendedDepartureTime}${plan.recommendedDepartureDate ? ` · ${plan.recommendedDepartureDate}` : ''}.`,
        lateNotice,
      ].join('\n')
    );
    await sql`
      UPDATE telegram_tracked_flights
      SET reminder_sent_at = NOW()
      WHERE chat_id = ${chatId} AND flight_iata = ${flightIata}
    `;
    return true;
  }

  const delayMinutes = getReminderCheckDelay(plan.minutesUntilDeparture);
  await setNextCheck(chatId, flightIata, delayMinutes);
  return false;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end('Method not allowed');
    return;
  }

  const expectedSecret = process.env.TELEGRAM_CRON_SECRET?.trim();
  if (
    !expectedSecret ||
    !secureSecretEquals(expectedSecret, getAuthorization(req))
  ) {
    res.statusCode = 401;
    res.end('Unauthorized');
    return;
  }

  try {
    const sql = getDatabase();
    const dueRows = await sql`
      SELECT
        tracked.chat_id,
        tracked.flight_iata,
        users.travel_minutes,
        users.safety_margin_minutes
      FROM telegram_tracked_flights AS tracked
      JOIN telegram_users AS users ON users.chat_id = tracked.chat_id
      WHERE tracked.reminder_sent_at IS NULL
        AND tracked.next_check_at <= NOW()
      ORDER BY tracked.next_check_at
      LIMIT 20
    `;
    const rows = dueRows as DueReminderRow[];
    let remindersSent = 0;
    let failures = 0;

    for (let index = 0; index < rows.length; index += 5) {
      const batch = rows.slice(index, index + 5);
      const results = await Promise.allSettled(batch.map(processReminder));
      for (let resultIndex = 0; resultIndex < results.length; resultIndex += 1) {
        const result = results[resultIndex];
        if (result.status === 'fulfilled') {
          if (result.value) remindersSent += 1;
          continue;
        }
        failures += 1;
        const row = batch[resultIndex];
        console.error(
          'Telegram reminder check failed:',
          result.reason instanceof Error ? result.reason.message : 'Unknown error'
        );
        const chatId = Number(row.chat_id);
        const flightIata = parseFlightIata(row.flight_iata);
        if (Number.isSafeInteger(chatId) && flightIata) {
          await setNextCheck(chatId, flightIata, 15);
        }
      }
    }

    sendJson(res, 200, {
      ok: true,
      checked: rows.length,
      remindersSent,
      failures,
    });
  } catch (error) {
    console.error(
      'Telegram reminder job failed:',
      error instanceof Error ? error.name : 'Unknown error'
    );
    sendJson(res, 500, { ok: false, error: 'Reminder job failed.' });
  }
}
