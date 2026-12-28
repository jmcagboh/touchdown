import { Flight, MarginOption, TransportMode } from '../types/flight';
import {
  computeDeparturePlan,
  formatMinutesToTime,
  formatTerminalLabel,
  getRealNowMinutes,
} from '../utils/timing';

interface DepartureHeroCardProps {
  flight: Flight;
  nowMinutes: number;
  clockMode: 'realtime' | 'simulated';
  onChangeMargin: (margin: MarginOption) => void;
  onEditTravelTime: () => void;
}

const MARGIN_OPTIONS: MarginOption[] = [10, 15, 30];

function getTransportIcon(mode: TransportMode): string {
  if (mode === 'transit') return 'train';
  if (mode === 'taxi') return 'local_taxi';
  if (mode === 'motorbike_taxi') return 'two_wheeler';
  return 'directions_car';
}

export function DepartureHeroCard({
  flight,
  nowMinutes,
  clockMode,
  onChangeMargin,
  onEditTravelTime,
}: DepartureHeroCardProps) {
  const flightNowMinutes =
    clockMode === 'realtime' && flight.destinationTimeZone
      ? getRealNowMinutes(flight.destinationTimeZone)
      : nowMinutes;
  const plan = computeDeparturePlan(
    flight,
    flightNowMinutes,
    clockMode === 'realtime' ? new Date() : undefined
  );
  const terminalLabel = formatTerminalLabel(flight.destinationCode, flight.terminal);
  const currentTimeFormatted = formatMinutesToTime(flightNowMinutes);

  const badgeColors =
    plan.tone === 'warning'
      ? 'bg-warning-container text-on-warning-container dark:bg-dark-secondary-container/25 dark:text-dark-secondary'
      : plan.tone === 'danger'
        ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
        : plan.tone === 'neutral'
          ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
          : 'bg-success-container text-on-success-container dark:bg-emerald-950/60 dark:text-emerald-300';

  return (
    <section
      aria-labelledby="departure-decision-title"
      className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
    >
      {/* Status Banner */}
      <div className="flex items-center justify-between gap-2">
        <span
          role="status"
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${badgeColors}`}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            {plan.statusIcon}
          </span>
          <span className="text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap">
            {plan.statusLabel}
          </span>
        </span>

        <span className="font-mono text-[12px] leading-[16px] tracking-[0.2px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {plan.countdownLabel}
        </span>
      </div>

      {/* Primary Departure Time */}
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1
            id="departure-decision-title"
            className="text-[12px] leading-[16px] tracking-[0.1px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            Départ conseillé vers {terminalLabel}
          </h1>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-[32px] leading-[36px] md:text-[40px] md:leading-[44px] tracking-[-0.5px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {plan.recommendedDepartureTime}
            </span>
            <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {flight.destinationTimeZone
                ? `heure locale ${flight.destinationCode}`
                : 'heure de référence'}{' '}
              · il est {currentTimeFormatted}
            </span>
            {plan.recommendedDepartureDate && (
              <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Date conseillée : {plan.recommendedDepartureDate}
              </span>
            )}
          </div>
        </div>

        {/* Travel time interactive chip */}
        <button
          type="button"
          onClick={onEditTravelTime}
          aria-label={`Modifier le temps de trajet (${flight.travelMinutes} min)`}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-[15px] text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            {getTransportIcon(flight.transportMode)}
          </span>
          <span className="tabular-nums">{flight.travelMinutes} min</span>
        </button>
      </div>

      {/* Safety Margin Selector */}
      <div className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
        <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Marge de sécurité
        </span>
        <div className="flex items-center gap-1.5" role="group" aria-label="Marge de sécurité">
          {MARGIN_OPTIONS.map((margin) => {
            const isSelected = flight.safetyMargin === margin;
            return (
              <button
                key={margin}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onChangeMargin(margin)}
                className={`inline-flex items-center px-3 py-1.5 min-h-[32px] rounded-full text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
                  isSelected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                <span className="tabular-nums">{margin} min</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
