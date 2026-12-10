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

export function getRealNowMinutes(): number {
  const now = new Date();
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

export type DepartureTone = 'warning' | 'success' | 'danger';

export interface DeparturePlan {
  recommendedDepartureTime: string;
  recommendedDepartureMinutes: number;
  minutesUntilDeparture: number;
  countdownLabel: string;
  statusLabel: string;
  statusIcon: string;
  tone: DepartureTone;
  summaryText: string;
}

export function computeDeparturePlan(flight: Flight, nowMinutes: number): DeparturePlan {
  const etaMinutes = parseTimeToMinutes(flight.estimatedArrivalTime);
  const departMinutesRaw = etaMinutes - flight.travelMinutes - flight.safetyMargin;
  const formattedDepart = formatMinutesToTime(departMinutesRaw);
  const etaDiff = resolveRelativeMinuteDiff(
    etaMinutes,
    nowMinutes,
    flight.status === 'landed'
  );
  const diffMinutes = etaDiff - flight.travelMinutes - flight.safetyMargin;

  if (flight.status === 'landed') {
    return {
      recommendedDepartureTime: formattedDepart,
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
      recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
      minutesUntilDeparture: diffMinutes,
      countdownLabel: overdue === 0 ? 'maintenant' : `il y a ${overdue} min`,
      statusLabel: 'Pars maintenant',
      statusIcon: 'directions_run',
      tone: 'danger',
      summaryText: `Départ immédiat recommandé · Prévu à ${formattedDepart}`,
    };
  }

  if (diffMinutes <= 25) {
    return {
      recommendedDepartureTime: formattedDepart,
      recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
      minutesUntilDeparture: diffMinutes,
      countdownLabel: `dans ${diffMinutes} min`,
      statusLabel: 'Prépare-toi à partir',
      statusIcon: 'schedule',
      tone: 'warning',
      summaryText: `Prépare-toi à partir · Départ à ${formattedDepart}`,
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
    recommendedDepartureMinutes: ((departMinutesRaw % 1440) + 1440) % 1440,
    minutesUntilDeparture: diffMinutes,
    countdownLabel,
    statusLabel: 'Tu as encore le temps',
    statusIcon: 'schedule',
    tone: 'success',
    summaryText: `Tu as encore le temps · Départ à ${formattedDepart}`,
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
    return { label: `Retard +${flight.delayMinutes} min`, tone: 'warning' };
  }
  return { label: "À l'heure", tone: 'success' };
}

export function formatTerminalLabel(destinationCode: string, terminal: string): string {
  const shortT = terminal.startsWith('T') ? terminal : terminal.replace('Terminal ', '');
  return `${destinationCode} ${shortT}`;
}
