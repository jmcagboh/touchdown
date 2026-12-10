import { Flight } from '../types/flight';

export interface FlightSearchResponse {
  configured: boolean;
  source: 'live' | 'simulated' | 'error';
  flights: Flight[];
  error?: string;
}

export async function searchLiveFlights(params: {
  flightIata?: string;
  arrIata?: string;
}): Promise<FlightSearchResponse> {
  const qs = new URLSearchParams();
  if (params.flightIata) qs.set('flightIata', params.flightIata);
  if (params.arrIata) qs.set('arrIata', params.arrIata);

  const response = await fetch(`/api/flights/search?${qs.toString()}`);
  const contentType = response.headers.get('content-type') || '';
  if (response.status === 404 || !contentType.includes('application/json')) {
    return {
      configured: false,
      source: 'simulated',
      flights: [],
    };
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    return {
      configured: true,
      source: 'error',
      flights: [],
      error: body.error || 'Erreur lors de la recherche en direct.',
    };
  }
  return (await response.json()) as FlightSearchResponse;
}

export async function fetchLiveFlightStatus(flightNumber: string): Promise<Flight | null> {
  const cleaned = flightNumber.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{2,8}$/.test(cleaned)) return null;

  try {
    const result = await searchLiveFlights({ flightIata: cleaned });
    if (result.source === 'live' && result.flights.length > 0) {
      return result.flights[0];
    }
    return null;
  } catch {
    return null;
  }
}
