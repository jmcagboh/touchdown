export type FlightStatus = 'on_time' | 'delayed' | 'landed' | 'boarding' | 'unknown';
export type FlightPhase = 'scheduled' | 'active' | 'landed' | 'unknown';

export type TransportMode = 'car' | 'transit' | 'taxi' | 'motorbike_taxi';

export type TabId = 'suivi' | 'rechercher' | 'alertes' | 'reglages';

export type MarginOption = 10 | 15 | 30;

export interface Flight {
  id: string;
  flightNumber: string;
  sharedFlightNumbers?: string[];
  airline: string;
  originCode: string;
  originCity: string;
  originTimeZone?: string;
  destinationCode: string;
  destinationCity: string;
  destinationTimeZone?: string;
  terminal: string;
  gate: string;
  baggageClaim: string;
  aircraft: string;
  departureTime: string; // HH:MM
  departureTimeIso?: string;
  scheduledArrivalTime: string; // HH:MM
  scheduledArrivalTimeIso?: string;
  estimatedArrivalTime: string; // HH:MM
  estimatedArrivalTimeIso?: string;
  arrivalTimeKind?: 'actual' | 'estimated' | 'scheduled' | 'unknown';
  delayMinutes: number;
  status: FlightStatus;
  phase?: FlightPhase;
  progressPercent: number;
  travelMinutes: number;
  transportMode: TransportMode;
  safetyMargin: MarginOption;
  lastUpdatedMinutesAgo: number;
}

export interface AlertRule {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

export interface FlightAlertItem {
  id: string;
  flightNumber: string;
  title: string;
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'success';
  read: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  defaultMargin: MarginOption;
  defaultTransportMode: TransportMode;
  pickupAirportCode: string;
  pickupAirportName: string;
  defaultTravelMinutes: number;
  clockMode: 'simulated' | 'realtime';
  simulatedNowMinutes: number; // minutes from 00:00 (default 17*60 + 34 = 1054)
}
