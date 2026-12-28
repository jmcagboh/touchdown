import { Flight } from '../types/flight';
import {
  computeDeparturePlan,
  formatFlightDate,
  getFlightStatusLabel,
  getRealNowMinutes,
} from '../utils/timing';
import type { AppSettings } from '../types/flight';

interface TrackedFlightsListProps {
  flights: Flight[];
  activeFlightId: string;
  nowMinutes: number;
  clockMode: AppSettings['clockMode'];
  onSelectFlight: (flightId: string) => void;
  onOpenSearch: () => void;
}

export function TrackedFlightsList({
  flights,
  activeFlightId,
  nowMinutes,
  clockMode,
  onSelectFlight,
  onOpenSearch,
}: TrackedFlightsListProps) {
  return (
    <section aria-labelledby="tracked-flights-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="tracked-flights-heading"
          className="text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface"
        >
          Mes vols suivis
        </h2>
        <span
          role="status"
          className="inline-flex items-center justify-center min-w-[24px] h-5 px-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-semibold text-[11px] leading-[14px] tabular-nums"
        >
          {flights.length}
        </span>
      </div>

      {flights.length === 0 ? (
        <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 text-center flex flex-col items-center gap-3">
          <span
            className="material-symbols-outlined text-[28px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-hidden="true"
          >
            flight_takeoff
          </span>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Aucun vol suivi pour le moment.
          </p>
          <button
            type="button"
            onClick={onOpenSearch}
            className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold cursor-pointer"
          >
            Suivre un vol
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {flights.map((flight) => {
            const isActive = flight.id === activeFlightId;
            const flightNowMinutes =
              clockMode === 'realtime' && flight.destinationTimeZone
                ? getRealNowMinutes(flight.destinationTimeZone)
                : nowMinutes;
            const plan = computeDeparturePlan(
              flight,
              flightNowMinutes,
              clockMode === 'realtime' ? new Date() : undefined
            );
            const arrivalDate = formatFlightDate(
              flight.estimatedArrivalTimeIso,
              flight.destinationTimeZone
            );
            const statusInfo = getFlightStatusLabel(flight);

            const badgeClass =
              statusInfo.tone === 'warning'
                ? 'bg-warning-container text-on-warning-container dark:bg-dark-secondary-container/25 dark:text-dark-secondary'
                : statusInfo.tone === 'neutral'
                  ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  : 'bg-success-container text-on-success-container dark:bg-emerald-950/60 dark:text-emerald-300';

            return (
              <button
                key={flight.id}
                type="button"
                onClick={() => onSelectFlight(flight.id)}
                aria-pressed={isActive}
                className={`w-full text-left rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer border ${
                  isActive
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[14px] leading-[18px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {flight.flightNumber}
                    </span>
                    <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {flight.originCode} → {flight.destinationCode}
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                        · Affiché
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {plan.summaryText}
                  </span>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {flight.arrivalTimeKind === 'scheduled'
                      ? 'Arrivée prévue'
                      : flight.arrivalTimeKind === 'actual'
                        ? 'Arrivée confirmée'
                        : 'Arrivée estimée'}{' '}
                    ·{' '}
                    {flight.destinationTimeZone
                      ? `heure locale ${flight.destinationCode}`
                      : `heure API · ${flight.destinationCode}`}
                    {arrivalDate && ` · ${arrivalDate}`}
                  </span>
                  <span className="font-mono text-[14px] leading-[18px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {flight.estimatedArrivalTime}
                  </span>
                  <span
                    role="status"
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap ${badgeClass}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
