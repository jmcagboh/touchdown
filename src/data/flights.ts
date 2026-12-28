import { AlertRule, AppSettings, Flight, FlightAlertItem } from '../types/flight';

const legacyDemoFlightIds = new Set(['af-1427', 'u2-4812', 'af-7621']);
const legacyDemoAlertIds = new Set(['alert-1', 'alert-2', 'alert-3']);

export function removeDemoFlights(flights: Flight[]): Flight[] {
  return flights.filter(
    (flight) =>
      !legacyDemoFlightIds.has(flight.id.toLowerCase()) &&
      !flight.id.toLowerCase().startsWith('sim-') &&
      !/^SIM(?:\s|$)/i.test(flight.flightNumber) &&
      !/démonstration|demonstration|simulé|simule|simulated/i.test(flight.airline)
  );
}

export function removeDemoAlerts(alerts: FlightAlertItem[]): FlightAlertItem[] {
  return alerts.filter(
    (alert) =>
      !legacyDemoAlertIds.has(alert.id) &&
      !/^SIM(?:\s|$)/i.test(alert.flightNumber) &&
      !/simulé|simule|simulated/i.test(`${alert.title} ${alert.message}`)
  );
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
