import type { Flight } from '../../src/types/flight.js';

export interface AviationStackFlight {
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
    codeshared?: {
      airline_name?: string;
      airline_iata?: string;
      flight_number?: string;
      flight_iata?: string;
    };
  };
  aircraft?: {
    iata?: string;
    icao?: string;
  };
}

function formatIsoTimeHHMM(isoString?: string, timeZone?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (!Number.isNaN(date.getTime()) && timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(date);
      const hour = parts.find((part) => part.type === 'hour')?.value;
      const minute = parts.find((part) => part.type === 'minute')?.value;
      if (hour && minute) return `${hour}:${minute}`;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : '—';
}

function getFlightCode(raw: AviationStackFlight): string {
  return (
    raw.flight?.iata ||
    `${raw.airline?.iata || ''}${raw.flight?.number || ''}`
  ).toUpperCase();
}

function formatFlightCode(value: string): string {
  return value.replace(/^([A-Z0-9]{2})(\d+)/, '$1 $2');
}

function getDelayMinutes(raw: AviationStackFlight): {
  minutes: number;
  hasDelayInformation: boolean;
} {
  const providedDelay = raw.arrival?.delay;
  if (typeof providedDelay === 'number' && Number.isFinite(providedDelay)) {
    return { minutes: Math.max(0, Math.round(providedDelay)), hasDelayInformation: true };
  }

  const scheduled = raw.arrival?.scheduled
    ? new Date(raw.arrival.scheduled).getTime()
    : Number.NaN;
  const estimated = raw.arrival?.actual || raw.arrival?.estimated;
  const estimatedTime = estimated ? new Date(estimated).getTime() : Number.NaN;
  if (
    Number.isFinite(scheduled) &&
    Number.isFinite(estimatedTime)
  ) {
    const differenceMinutes = Math.round((estimatedTime - scheduled) / 60_000);
    return {
      minutes: Math.max(0, differenceMinutes),
      hasDelayInformation: differenceMinutes !== 0,
    };
  }
  return { minutes: 0, hasDelayInformation: false };
}

function getFlightIdentity(raw: AviationStackFlight, flightIata: string): string {
  const code = raw.flight?.codeshared?.flight_iata || flightIata;
  const schedule = raw.departure?.scheduled || raw.departure?.actual ||
    raw.departure?.estimated || raw.arrival?.scheduled ||
    raw.arrival?.estimated || raw.arrival?.actual || '';
  const scheduleTime = schedule.slice(0, 16);
  return [
    code.toUpperCase(),
    raw.departure?.iata?.toUpperCase() || '',
    raw.arrival?.iata?.toUpperCase() || '',
    scheduleTime,
  ].join('|');
}

function mapAviationStackFlight(raw: AviationStackFlight, identity: string): Flight {
  const marketedIata = getFlightCode(raw);
  const operatingIata = (
    raw.flight?.codeshared?.flight_iata || marketedIata
  ).toUpperCase();
  const displayedCode = formatFlightCode(operatingIata);
  const statusRaw = (raw.flight_status || '').toLowerCase();
  const delay = getDelayMinutes(raw);
  const mappedStatus: Flight['status'] =
    statusRaw === 'landed'
      ? 'landed'
      : statusRaw === 'delayed'
        ? 'delayed'
        : delay.minutes >= 5
          ? 'delayed'
          : delay.hasDelayInformation
            ? 'on_time'
            : 'unknown';
  const phase: NonNullable<Flight['phase']> =
    statusRaw === 'landed'
      ? 'landed'
      : statusRaw === 'active'
        ? 'active'
        : statusRaw === 'scheduled'
          ? 'scheduled'
          : 'unknown';
  const destinationCode = (raw.arrival?.iata || '').toUpperCase();
  const arrivalTime =
    statusRaw === 'landed'
      ? raw.arrival?.actual || raw.arrival?.estimated || raw.arrival?.scheduled
      : raw.arrival?.estimated || raw.arrival?.scheduled || raw.arrival?.actual;
  const departureTime =
    raw.departure?.actual || raw.departure?.estimated || raw.departure?.scheduled;
  const departureIso = departureTime || '';
  const arrivalIso = arrivalTime || '';
  const scheduledArrivalIso = raw.arrival?.scheduled || '';
  const departureEpoch = departureIso ? new Date(departureIso).getTime() : Number.NaN;
  const arrivalEpoch = arrivalIso ? new Date(arrivalIso).getTime() : Number.NaN;
  const nowEpoch = Date.now();
  const progress =
    phase === 'scheduled'
      ? 0
      : !Number.isFinite(departureEpoch) ||
          !Number.isFinite(arrivalEpoch) ||
          arrivalEpoch <= departureEpoch
        ? 0
        : statusRaw === 'landed'
          ? 100
          : Math.max(
              8,
              Math.min(
                96,
                Math.round(
                  ((nowEpoch - departureEpoch) / (arrivalEpoch - departureEpoch)) *
                    100
                )
              )
            );
  const sharedFlightNumbers = [...new Set([marketedIata, operatingIata])]
    .filter((code) => code && code !== operatingIata)
    .map(formatFlightCode);

  return {
    id: `live-${identity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    flightNumber: displayedCode || 'VOL',
    sharedFlightNumbers,
    airline:
      raw.flight?.codeshared?.airline_name ||
      raw.airline?.name ||
      'Compagnie aérienne',
    originCode: (raw.departure?.iata || '').toUpperCase(),
    originCity: raw.departure?.airport || raw.departure?.iata || 'Origine',
    originTimeZone: raw.departure?.timezone,
    destinationCode,
    destinationCity: raw.arrival?.airport || destinationCode || 'Aéroport',
    destinationTimeZone: raw.arrival?.timezone,
    terminal: raw.arrival?.terminal || '—',
    gate: raw.arrival?.gate ? `Porte ${raw.arrival.gate}` : 'Porte à venir',
    baggageClaim: raw.arrival?.baggage ? `Tapis ${raw.arrival.baggage}` : 'Tapis à venir',
    aircraft: raw.aircraft?.iata || 'Appareil commercial',
    departureTime: formatIsoTimeHHMM(departureIso, raw.departure?.timezone),
    departureTimeIso: departureIso || undefined,
    scheduledArrivalTime: formatIsoTimeHHMM(
      scheduledArrivalIso,
      raw.arrival?.timezone
    ),
    scheduledArrivalTimeIso: scheduledArrivalIso || undefined,
    estimatedArrivalTime: formatIsoTimeHHMM(arrivalIso, raw.arrival?.timezone),
    estimatedArrivalTimeIso: arrivalIso || undefined,
    arrivalTimeKind: raw.arrival?.actual
      ? 'actual'
      : raw.arrival?.estimated
        ? 'estimated'
        : raw.arrival?.scheduled
          ? 'scheduled'
          : 'unknown',
    delayMinutes: delay.minutes,
    status: mappedStatus,
    phase,
    progressPercent: progress,
    travelMinutes: 35,
    transportMode: 'car',
    safetyMargin: 15,
    lastUpdatedMinutesAgo: 0,
  };
}

export function mapAviationStackFlights(rawFlights: AviationStackFlight[]): Flight[] {
  const flightsByIdentity = new Map<string, Flight>();

  for (const raw of rawFlights) {
    const marketedIata = getFlightCode(raw);
    const identity = getFlightIdentity(raw, marketedIata);
    const flight = mapAviationStackFlight(raw, identity);
    const existing = flightsByIdentity.get(identity);
    if (existing) {
      const aliases = new Set([
        ...(existing.sharedFlightNumbers || []),
        ...(flight.sharedFlightNumbers || []),
        ...(existing.flightNumber !== flight.flightNumber ? [flight.flightNumber] : []),
      ]);
      existing.sharedFlightNumbers = [...aliases].filter(
        (number) => number !== existing.flightNumber
      );
      continue;
    }
    flightsByIdentity.set(identity, flight);
  }

  return [...flightsByIdentity.values()];
}
