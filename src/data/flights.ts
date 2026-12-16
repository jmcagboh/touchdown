import { AlertRule, AppSettings, Flight, FlightAlertItem } from '../types/flight';
import { formatMinutesToTime, getRealNowMinutes } from '../utils/timing';

export function buildInitialTrackedFlights(baseNowMinutes = getRealNowMinutes()): Flight[] {
  return [
    {
      id: 'sim-101',
      flightNumber: 'SIM 101',
      airline: 'Vol de démonstration',
      originCode: 'ACC',
      originCity: 'Accra',
      destinationCode: 'LFW',
      destinationCity: 'Lomé',
      destinationTimeZone: 'Africa/Lome',
      terminal: '1',
      gate: 'Porte à venir',
      baggageClaim: 'Tapis à venir',
      aircraft: 'Données simulées',
      departureTime: formatMinutesToTime(baseNowMinutes - 69),
      scheduledArrivalTime: formatMinutesToTime(baseNowMinutes + 56),
      estimatedArrivalTime: formatMinutesToTime(baseNowMinutes + 68),
      delayMinutes: 12,
      status: 'delayed',
      progressPercent: 75,
      travelMinutes: 35,
      transportMode: 'car',
      safetyMargin: 15,
      lastUpdatedMinutesAgo: 1,
    },
    {
      id: 'sim-202',
      flightNumber: 'SIM 202',
      airline: 'Vol de démonstration',
      originCode: 'ABJ',
      originCity: 'Abidjan',
      destinationCode: 'LFW',
      destinationCity: 'Lomé',
      destinationTimeZone: 'Africa/Lome',
      terminal: '1',
      gate: 'Porte à venir',
      baggageClaim: 'Tapis à venir',
      aircraft: 'Données simulées',
      departureTime: formatMinutesToTime(baseNowMinutes + 11),
      scheduledArrivalTime: formatMinutesToTime(baseNowMinutes + 161),
      estimatedArrivalTime: formatMinutesToTime(baseNowMinutes + 161),
      delayMinutes: 0,
      status: 'on_time',
      progressPercent: 42,
      travelMinutes: 35,
      transportMode: 'car',
      safetyMargin: 15,
      lastUpdatedMinutesAgo: 2,
    },
    {
      id: 'sim-303',
      flightNumber: 'SIM 303',
      airline: 'Vol de démonstration',
      originCode: 'CDG',
      originCity: 'Paris',
      destinationCode: 'LFW',
      destinationCity: 'Lomé',
      destinationTimeZone: 'Africa/Lome',
      terminal: '1',
      gate: 'Porte à venir',
      baggageClaim: 'Tapis à venir',
      aircraft: 'Données simulées',
      departureTime: formatMinutesToTime(baseNowMinutes - 119),
      scheduledArrivalTime: formatMinutesToTime(baseNowMinutes - 24),
      estimatedArrivalTime: formatMinutesToTime(baseNowMinutes - 24),
      delayMinutes: 0,
      status: 'landed',
      progressPercent: 100,
      travelMinutes: 35,
      transportMode: 'car',
      safetyMargin: 15,
      lastUpdatedMinutesAgo: 4,
    },
  ];
}

export function buildSearchableCatalog(baseNowMinutes = getRealNowMinutes()): Flight[] {
  return [
    ...buildInitialTrackedFlights(baseNowMinutes),
    {
      id: 'sim-404',
      flightNumber: 'SIM 404',
      airline: 'Vol de démonstration',
      originCode: 'ADD',
      originCity: 'Addis-Abeba',
      destinationCode: 'LFW',
      destinationCity: 'Lomé',
      destinationTimeZone: 'Africa/Lome',
      terminal: '1',
      gate: 'Porte à venir',
      baggageClaim: 'Tapis à venir',
      aircraft: 'Données simulées',
      departureTime: formatMinutesToTime(baseNowMinutes + 21),
      scheduledArrivalTime: formatMinutesToTime(baseNowMinutes + 101),
      estimatedArrivalTime: formatMinutesToTime(baseNowMinutes + 108),
      delayMinutes: 7,
      status: 'delayed',
      progressPercent: 55,
      travelMinutes: 35,
      transportMode: 'car',
      safetyMargin: 15,
      lastUpdatedMinutesAgo: 1,
    },
  ];
}

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'rule-depart',
    title: 'Rappel avant le départ',
    description: 'Notification 10 min avant l’heure de départ conseillée.',
    enabled: true,
  },
  {
    id: 'rule-delay',
    title: 'Changement d’ETA et retards',
    description: 'Alerte dès que l’heure d’atterrissage bouge de plus de 5 min.',
    enabled: true,
  },
  {
    id: 'rule-touchdown',
    title: 'Confirmation d’atterrissage',
    description: 'Notification immédiate lorsque l’avion touche la piste.',
    enabled: true,
  },
  {
    id: 'rule-baggage',
    title: 'Porte et tapis bagages',
    description: 'Envoie le numéro du tapis dès qu’il est attribué au terminal.',
    enabled: false,
  },
];

export function buildInitialAlerts(baseNowMinutes = getRealNowMinutes()): FlightAlertItem[] {
  const eta1 = formatMinutesToTime(baseNowMinutes + 68);
  const sched1 = formatMinutesToTime(baseNowMinutes + 56);
  const depart1 = formatMinutesToTime(baseNowMinutes + 18);
  const eta3 = formatMinutesToTime(baseNowMinutes - 24);
  const eta2 = formatMinutesToTime(baseNowMinutes + 161);
  const depart2 = formatMinutesToTime(baseNowMinutes + 111);

  return [
    {
      id: 'alert-1',
      flightNumber: 'SIM 101',
      title: 'Retard simulé +12 min',
      message: `Nouvel ETA à ${eta1} (au lieu de ${sched1}). Départ conseillé à ${depart1} pour LFW.`,
      timestamp: formatMinutesToTime(baseNowMinutes - 2),
      severity: 'warning',
      read: false,
    },
    {
      id: 'alert-2',
      flightNumber: 'SIM 303',
      title: 'Avion posé à Lomé',
      message: `Le vol simulé s’est posé à LFW à ${eta3}.`,
      timestamp: formatMinutesToTime(baseNowMinutes - 23),
      severity: 'success',
      read: true,
    },
    {
      id: 'alert-3',
      flightNumber: 'SIM 202',
      title: 'Vol suivi activé',
      message: `ABJ → LFW à l’heure. Départ conseillé à ${depart2} pour une arrivée à ${eta2}.`,
      timestamp: formatMinutesToTime(baseNowMinutes - 44),
      severity: 'info',
      read: true,
    },
  ];
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  defaultMargin: 15,
  defaultTransportMode: 'car',
  pickupAirportCode: 'LFW',
  pickupAirportName: 'Lomé - Aéroport international Gnassingbé Eyadéma',
  defaultTravelMinutes: 35,
  clockMode: 'realtime',
  simulatedNowMinutes: 17 * 60 + 34,
};
