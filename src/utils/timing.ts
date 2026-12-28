import { Flight } from '../types/flight';

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatFlightDate(isoString?: string, timeZone?: string): string {
  if (!isoString || !timeZone) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return '';
  }
}

function formatEpochTime(
  epoch: number,
  timeZone: string | undefined,
  fallbackMinutes: number
): string {
  if (timeZone) {
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(epoch));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return formatMinutesToTime(fallbackMinutes);
}

export function getRealNowMinutes(timeZone?: string): number {
  const now = new Date();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(now);
      const hour = Number(parts.find((part) => part.type === 'hour')?.value);
      const minute = Number(parts.find((part) => part.type === 'minute')?.value);
      if (Number.isFinite(hour) && Number.isFinite(minute)) return hour * 60 + minute;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Resolves 24-hour clock wrap-around for upcoming or recently passed flights.
 * For example, if it is 22:30 (1350) and an active flight arrives at 00:15 (15),
 * it is treated as +105 min ahead rather than -1335 min behind.
 */
export function resolveRelativeMinuteDiff(
  targetMinutes: number,
  nowMinutes: number,
  isLanded: boolean
): number {
  let diff = targetMinutes - nowMinutes;
  if (!isLanded && diff < -360) {
    diff += 1440;
  } else if (isLanded && diff > 360) {
    diff -= 1440;
  }
  return diff;
}

export type DepartureTone = 'warning' | 'success' | 'danger' | 'neutral';

export interface DeparturePlan {
  recommendedDepartureTime: string;
  recommendedDepartureDate?: string;
  recommendedDepartureMinutes: number;
  minutesUntilDeparture: number;
  countdownLabel: string;
  statusLabel: string;
  statusIcon: string;
  tone: DepartureTone;
  summaryText: string;
}

export function computeDeparturePlan(
  flight: Flight,
  nowMinutes: number,
  nowDate?: Date
): DeparturePlan {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(flight.estimatedArrivalTime)) {
    return {
      recommendedDepartureTime: '—',
      recommendedDepartureMinutes: 0,
      minutesUntilDeparture: 0,
      countdownLabel: 'horaire indisponible',
      statusLabel: 'Horaire indisponible',
      statusIcon: 'schedule',
      tone: 'neutral',
      summaryText: 'Heure d’arrivée indisponible',
    };
  }

  const etaMinutes = parseTimeToMinutes(flight.estimatedArrivalTime);
  const departMinutesRaw = etaMinutes - flight.travelMinutes - flight.safetyMargin;
  const arrivalEpoch = flight.estimatedArrivalTimeIso
    ? new Date(flight.estimatedArrivalTimeIso).getTime()
    : Number.NaN;
  const hasAbsoluteTime =
    nowDate !== undefined && Number.isFinite(arrivalEpoch);
  const departureEpoch = hasAbsoluteTime
    ? arrivalEpoch - (flight.travelMinutes + flight.safetyMargin) * 60_000
    : Number.NaN;
  const formattedDepart = hasAbsoluteTime
    ? formatEpochTime(
        departureEpoch,
        flight.destinationTimeZone,
        departMinutesRaw
      )
    : formatMinutesToTime(departMinutesRaw);
  const recommendedDepartureDate =
    hasAbsoluteTime && flight.destinationTimeZone
      ? formatFlightDate(new Date(departureEpoch).toISOString(), flight.destinationTimeZone)
      : undefined;
  const etaDiff = hasAbsoluteTime
    ? Math.round((departureEpoch - nowDate.getTime()) / 60_000)
    : resolveRelativeMinuteDiff(
        etaMinutes,
        nowMinutes,
        flight.status === 'landed'
      ) -
      flight.travelMinutes -
      flight.safetyMargin;
  const diffMinutes = etaDiff;
  const formattedDepartureContext = recommendedDepartureDate
    ? `${formattedDepart} · ${recommendedDepartureDate}`
    : formattedDepart;

  if (flight.status === 'landed') {
    return {
      recommendedDepartureTime: formattedDepart,
      recommendedDepartureDate,
      recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
      minutesUntilDeparture: diffMinutes,
      countdownLabel: 'atterri',
      statusLabel: 'Avion posé',
      statusIcon: 'check_circle',
      tone: 'success',
      summaryText: `L'avion est posé · Terminal ${flight.terminal}`,
    };
  }

  if (diffMinutes <= 0) {
    const overdue = Math.abs(diffMinutes);
    return {
      recommendedDepartureTime: formattedDepart,
      recommendedDepartureDate,
      recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
      minutesUntilDeparture: diffMinutes,
      countdownLabel: overdue === 0 ? 'maintenant' : `il y a ${overdue} min`,
      statusLabel: 'Pars maintenant',
      statusIcon: 'directions_run',
      tone: 'danger',
      summaryText: `Départ immédiat recommandé · Prévu à ${formattedDepartureContext}`,
    };
  }

  if (diffMinutes <= 25) {
    return {
      recommendedDepartureTime: formattedDepart,
      recommendedDepartureDate,
      recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
      minutesUntilDeparture: diffMinutes,
      countdownLabel: `dans ${diffMinutes} min`,
      statusLabel: 'Prépare-toi à partir',
      statusIcon: 'schedule',
      tone: 'warning',
      summaryText: `Prépare-toi à partir · Départ à ${formattedDepartureContext}`,
    };
  }

  const hours = Math.floor(diffMinutes / 60);
  const remMins = diffMinutes % 60;
  const countdownLabel =
    hours > 0
      ? `dans ${hours}h${remMins > 0 ? String(remMins).padStart(2, '0') : ''}`
      : `dans ${diffMinutes} min`;

  return {
    recommendedDepartureTime: formattedDepart,
    recommendedDepartureDate,
    recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
    minutesUntilDeparture: diffMinutes,
    countdownLabel,
    statusLabel: 'Tu as encore le temps',
    statusIcon: 'schedule',
    tone: 'success',
    summaryText: `Tu as encore le temps · Départ à ${formattedDepartureContext}`,
  };
}

export function getFlightStatusLabel(flight: Flight): {
  label: string;
  tone: 'warning' | 'success' | 'neutral';
} {
  if (flight.status === 'landed') {
    return { label: 'Atterri', tone: 'success' };
  }
  if (flight.status === 'delayed' || flight.delayMinutes > 0) {
    return {
      label:
        flight.delayMinutes > 0
          ? `Retard +${flight.delayMinutes} min`
          : 'Retard annoncé',
      tone: 'warning',
    };
  }
  if (flight.status === 'unknown') {
    return { label: 'Statut inconnu', tone: 'neutral' };
  }
  if (flight.status === 'on_time') {
    return { label: "À l'heure", tone: 'success' };
  }
  return { label: 'Statut inconnu', tone: 'neutral' };
}

export function formatTerminalLabel(destinationCode: string, terminal: string): string {
  const shortT = terminal.startsWith('T') ? terminal : terminal.replace('Terminal ', '');
  return `${destinationCode} ${shortT}`;
}
