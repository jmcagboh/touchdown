import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mapAviationStackFlights,
  type AviationStackFlight,
} from './aviationstack';

function makeSharedFlight(
  flightIata: string,
  carrier: string
): AviationStackFlight {
  return {
    flight_status: 'scheduled',
    departure: {
      airport: 'Charles De Gaulle',
      iata: 'CDG',
      timezone: 'Europe/Paris',
      scheduled: '2026-12-28T15:20:00Z',
    },
    arrival: {
      airport: 'Lome',
      iata: 'LFW',
      timezone: 'Africa/Lome',
      scheduled: '2026-12-28T21:55:00Z',
      estimated: '2026-12-28T21:55:00Z',
      delay: null,
    },
    airline: { name: carrier },
    flight: {
      iata: flightIata,
      codeshared: {
        airline_name: 'Air France',
        flight_iata: 'AF860',
      },
    },
  };
}

test('groups codeshares and displays each airport time in its local timezone', () => {
  const flights = mapAviationStackFlights([
    makeSharedFlight('KL2276', 'KLM'),
    makeSharedFlight('DL8191', 'Delta Air Lines'),
  ]);

  assert.equal(flights.length, 1);
  assert.equal(flights[0].flightNumber, 'AF 860');
  assert.deepEqual(flights[0].sharedFlightNumbers, ['KL 2276', 'DL 8191']);
  assert.equal(flights[0].departureTime, '16:20');
  assert.equal(flights[0].estimatedArrivalTime, '21:55');
  assert.equal(flights[0].status, 'unknown');
  assert.equal(flights[0].phase, 'scheduled');
});

test('keeps separate same-day services distinct when their departure times differ', () => {
  const laterService = makeSharedFlight('KL2276', 'KLM');
  laterService.departure!.scheduled = '2026-12-28T17:20:00Z';

  const flights = mapAviationStackFlights([
    makeSharedFlight('KL2276', 'KLM'),
    laterService,
  ]);

  assert.equal(flights.length, 2);
});

test('does not claim a flight is on time when the API gives no delay evidence', () => {
  const flight = makeSharedFlight('KL2276', 'KLM');
  delete flight.arrival?.estimated;

  const [mapped] = mapAviationStackFlights([flight]);

  assert.equal(mapped.status, 'unknown');
});

test('derives delay from estimated versus scheduled arrival when delay is absent', () => {
  const flight = makeSharedFlight('KL2276', 'KLM');
  flight.arrival!.estimated = '2026-12-28T22:07:00Z';

  const [mapped] = mapAviationStackFlights([flight]);

  assert.equal(mapped.delayMinutes, 12);
  assert.equal(mapped.status, 'delayed');
});

test('marks on-time only when AviationStack explicitly reports zero delay', () => {
  const flight = makeSharedFlight('KL2276', 'KLM');
  flight.arrival!.delay = 0;

  const [mapped] = mapAviationStackFlights([flight]);

  assert.equal(mapped.status, 'on_time');
});

test('leaves absent schedule times blank instead of inventing midnight', () => {
  const flight = makeSharedFlight('KL2276', 'KLM');
  delete flight.departure?.scheduled;
  delete flight.arrival?.scheduled;
  delete flight.arrival?.estimated;

  const [mapped] = mapAviationStackFlights([flight]);

  assert.equal(mapped.departureTime, '—');
  assert.equal(mapped.scheduledArrivalTime, '—');
  assert.equal(mapped.estimatedArrivalTime, '—');
});
