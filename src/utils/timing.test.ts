import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDeparturePlan,
  formatMinutesToTime,
  getRealNowMinutes,
  parseTimeToMinutes,
  resolveRelativeMinuteDiff,
} from './timing';
import type { Flight } from '../types/flight';

test('formats and parses minutes around midnight', () => {
  assert.equal(formatMinutesToTime(1440), '00:00');
  assert.equal(formatMinutesToTime(-5), '23:55');
  assert.equal(parseTimeToMinutes('23:45'), 1425);
});

test('resolves an arrival after midnight', () => {
  assert.equal(resolveRelativeMinuteDiff(15, 1350, false), 105);
  assert.equal(resolveRelativeMinuteDiff(1415, 120, false), 1295);
});

test('resolves a landed flight before midnight', () => {
  assert.equal(resolveRelativeMinuteDiff(1380, 120, true), -180);
});

test('reads the current time in the selected airport timezone', () => {
  const expected = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Lome',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(new Date())
    .filter((part) => part.type === 'hour' || part.type === 'minute')
    .map((part) => Number(part.value));

  assert.equal(getRealNowMinutes('Africa/Lome'), expected[0] * 60 + expected[1]);
});

test('computes departure plan with travel and safety margin', () => {
  const flight: Flight = {
    id: 'test',
    flightNumber: 'AF 1',
    airline: 'Air France',
    originCode: 'ACC',
    originCity: 'Accra',
    destinationCode: 'LFW',
    destinationCity: 'Lomé',
    destinationTimeZone: 'Africa/Lome',
    terminal: '1',
    gate: 'F1',
    baggageClaim: 'T1',
    aircraft: 'A320',
    departureTime: '12:00',
    scheduledArrivalTime: '14:00',
    estimatedArrivalTime: '14:00',
    delayMinutes: 0,
    status: 'on_time',
    progressPercent: 50,
    travelMinutes: 35,
    transportMode: 'car',
    safetyMargin: 15,
    lastUpdatedMinutesAgo: 0,
  };

  const plan = computeDeparturePlan(flight, 780);
  assert.equal(plan.recommendedDepartureTime, '13:10');
  assert.equal(plan.minutesUntilDeparture, 10);
  assert.equal(plan.statusLabel, 'Prépare-toi à partir');
});

test('does not recommend a departure time when arrival time is missing', () => {
  const flight: Flight = {
    id: 'missing-eta',
    flightNumber: 'AF 1',
    airline: 'Air France',
    originCode: 'CDG',
    originCity: 'Paris',
    destinationCode: 'LFW',
    destinationCity: 'Lomé',
    terminal: '—',
    gate: '—',
    baggageClaim: '—',
    aircraft: '—',
    departureTime: '16:20',
    scheduledArrivalTime: '—',
    estimatedArrivalTime: '—',
    delayMinutes: 0,
    status: 'unknown',
    progressPercent: 50,
    travelMinutes: 35,
    transportMode: 'car',
    safetyMargin: 15,
    lastUpdatedMinutesAgo: 0,
  };

  const plan = computeDeparturePlan(flight, 780);
  assert.equal(plan.recommendedDepartureTime, '—');
  assert.equal(plan.statusLabel, 'Horaire indisponible');
});

test('uses the arrival date for overnight flights in real-time mode', () => {
  const flight: Flight = {
    id: 'overnight',
    flightNumber: 'ET 517',
    airline: 'Ethiopian Airlines',
    originCode: 'ADD',
    originCity: 'Addis Ababa',
    originTimeZone: 'Africa/Addis_Ababa',
    destinationCode: 'LFW',
    destinationCity: 'Lomé',
    destinationTimeZone: 'Africa/Lome',
    terminal: '—',
    gate: '—',
    baggageClaim: '—',
    aircraft: '—',
    departureTime: '15:50',
    departureTimeIso: '2026-12-28T12:50:00Z',
    scheduledArrivalTime: '11:30',
    estimatedArrivalTime: '11:30',
    estimatedArrivalTimeIso: '2026-12-29T11:30:00Z',
    arrivalTimeKind: 'scheduled',
    delayMinutes: 0,
    status: 'unknown',
    phase: 'scheduled',
    progressPercent: 0,
    travelMinutes: 35,
    transportMode: 'car',
    safetyMargin: 15,
    lastUpdatedMinutesAgo: 0,
  };

  const plan = computeDeparturePlan(
    flight,
    16 * 60,
    new Date('2026-12-28T16:00:00Z')
  );

  assert.equal(plan.recommendedDepartureTime, '10:40');
  assert.equal(plan.minutesUntilDeparture, 1120);
  assert.match(plan.recommendedDepartureDate || '', /29/);
});
