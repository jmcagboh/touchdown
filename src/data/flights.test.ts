import assert from 'node:assert/strict';
import test from 'node:test';
import { Flight, FlightAlertItem } from '../types/flight';
import { removeDemoAlerts, removeDemoFlights } from './flights';

test('removes seeded demo flights while retaining user-added flights', () => {
  const flights = [
    makeFlight('sim-101', 'SIM 101', 'Vol de démonstration'),
    makeFlight('af-1427', 'AF 1427', 'Air France'),
    makeFlight('custom-user-flight', 'ET 508', 'Ethiopian Airlines'),
  ];

  assert.deepEqual(
    removeDemoFlights(flights).map((flight) => flight.id),
    ['custom-user-flight']
  );
});

test('removes seeded demo alerts while retaining alerts for real flights', () => {
  const alerts = [
    makeAlert('alert-1', 'SIM 101', 'Retard simulé'),
    makeAlert('real-alert', 'ET 508', 'Retard confirmé'),
  ];

  assert.deepEqual(
    removeDemoAlerts(alerts).map((alert) => alert.id),
    ['real-alert']
  );
});

function makeFlight(id: string, flightNumber: string, airline: string): Flight {
  return {
    id,
    flightNumber,
    airline,
    originCode: 'ACC',
    originCity: 'Accra',
    destinationCode: 'LFW',
    destinationCity: 'Lomé',
    destinationTimeZone: 'Africa/Lome',
    terminal: '—',
    gate: '—',
    baggageClaim: '—',
    aircraft: '—',
    departureTime: '10:00',
    scheduledArrivalTime: '12:00',
    estimatedArrivalTime: '12:00',
    delayMinutes: 0,
    status: 'on_time',
    progressPercent: 50,
    travelMinutes: 35,
    transportMode: 'car',
    safetyMargin: 15,
    lastUpdatedMinutesAgo: 0,
  };
}

function makeAlert(id: string, flightNumber: string, title: string): FlightAlertItem {
  return {
    id,
    flightNumber,
    title,
    message: title,
    timestamp: '10:00',
    severity: 'info',
    read: true,
  };
}
