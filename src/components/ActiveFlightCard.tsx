import { Flight } from '../types/flight';
import { formatFlightDate, getFlightStatusLabel } from '../utils/timing';

interface ActiveFlightCardProps {
  flight: Flight;
  onRefreshFlight: (flightId: string) => void;
  onRemoveFlight: (flightId: string) => void;
  canRemove: boolean;
  isRefreshing?: boolean;
}

export function ActiveFlightCard({
  flight,
  onRefreshFlight,
  onRemoveFlight,
  canRemove,
  isRefreshing = false,
}: ActiveFlightCardProps) {
  const statusInfo = getFlightStatusLabel(flight);
  const departureDate = formatFlightDate(
    flight.departureTimeIso,
    flight.originTimeZone
  );
  const arrivalDate = formatFlightDate(
    flight.estimatedArrivalTimeIso,
    flight.destinationTimeZone
  );

  const badgeStyle =
    statusInfo.tone === 'warning'
      ? 'bg-warning-container text-on-warning-container dark:bg-dark-secondary-container/25 dark:text-dark-secondary'
      : statusInfo.tone === 'neutral'
        ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
        : 'bg-success-container text-on-success-container dark:bg-emerald-950/60 dark:text-emerald-300';

  const shortTerminal =
    flight.terminal === '—'
      ? 'Terminal à confirmer'
      : flight.terminal.startsWith('T')
        ? flight.terminal
        : `T${flight.terminal}`;

  return (
    <article
      aria-label={`Détails du vol actif ${flight.flightNumber}`}
      className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[14px] leading-[18px] tracking-[0.2px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
            {flight.flightNumber}
          </span>
          <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {flight.airline}
          </span>
        </div>

        <span role="status" className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${badgeStyle}`}>
          <span className="text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap">
            {statusInfo.label}
          </span>
        </span>
      </header>

      {/* ETA Highlight */}
      <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-xl p-3 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {flight.status === 'landed'
              ? 'Atterrissage confirmé'
              : flight.arrivalTimeKind === 'scheduled'
                ? `Arrivée prévue (${flight.destinationTimeZone ? 'heure locale' : 'heure API'})`
                : `Arrivée estimée (${flight.destinationTimeZone ? 'heure locale' : 'heure API'})`}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-[24px] leading-[30px] tracking-[-0.25px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {flight.estimatedArrivalTime}
            </span>
              {arrivalDate && (
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {arrivalDate}
                </span>
              )}
            {flight.estimatedArrivalTime !== flight.scheduledArrivalTime && (
              <span className="font-mono text-[12px] leading-[16px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant line-through tabular-nums">
                {flight.scheduledArrivalTime}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Arrivée
          </span>
          <span className="font-mono text-[14px] leading-[18px] tracking-[0.2px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            {flight.destinationCode} · {shortTerminal}
          </span>
        </div>
      </div>

      {/* Route Progress Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="font-mono text-[14px] leading-[18px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Départ · {flight.originCode} (
              {flight.originTimeZone ? 'heure locale' : 'heure API'})
            </span>
            <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {flight.departureTime}
              {departureDate && ` · ${departureDate}`}
            </span>
          </div>

          <div className="flex-1 flex items-center gap-1.5 px-2">
            <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-transform duration-300 origin-left"
                style={{
                  width:
                    flight.phase === 'scheduled'
                      ? '0%'
                      : `${Math.max(8, Math.min(100, flight.progressPercent))}%`,
                }}
              />
            </div>
            <span
              className="material-symbols-outlined touchdown-flight-float text-[18px] text-light-primary dark:text-dark-primary rotate-90"
              aria-hidden="true"
            >
              flight
            </span>
          </div>

          <div className="flex flex-col items-end">
            <span className="font-mono text-[14px] leading-[18px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Arrivée · {flight.destinationCode} (
              {flight.destinationTimeZone ? 'heure locale' : 'heure API'})
            </span>
            <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {flight.estimatedArrivalTime}
              {arrivalDate && ` · ${arrivalDate}`}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <span
              role="status"
              aria-label="Mise à jour en direct"
              className="touchdown-live-pulse inline-block w-2 h-2 rounded-full bg-success shrink-0"
            />
            <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {flight.phase === 'landed' || flight.status === 'landed'
                ? 'Atterri'
                : flight.phase === 'active'
                  ? 'En vol'
                  : flight.phase === 'scheduled'
                    ? 'Programmé'
                    : 'Phase inconnue'}{' '}
              · Mis à jour il y a{' '}
              {flight.lastUpdatedMinutesAgo} min
            </span>
          </div>
          <span className="font-mono text-[12px] leading-[16px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {flight.gate}
          </span>
        </div>
      </div>

      {/* Subtle Secondary Details & Actions */}
      <div className="pt-2.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between gap-2 text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span className="truncate">
          {flight.baggageClaim} · {flight.aircraft}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onRefreshFlight(flight.id)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1 font-semibold text-light-primary dark:text-dark-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded cursor-pointer disabled:cursor-wait disabled:opacity-60"
          >
            <span className={`material-symbols-outlined text-[15px] ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true">
              refresh
            </span>
            <span>{isRefreshing ? 'Actualisation...' : 'Actualiser'}</span>
          </button>

          {canRemove && (
            <button
              type="button"
              onClick={() => onRemoveFlight(flight.id)}
              className="inline-flex items-center gap-1 font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error rounded cursor-pointer"
            >
              <span>Retirer</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
