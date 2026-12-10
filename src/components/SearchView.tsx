import { FormEvent, useEffect, useMemo, useState } from 'react';
import { buildSearchableCatalog } from '../data/flights';
import { searchLiveFlights } from '../services/flightApi';
import { AppSettings, Flight } from '../types/flight';
import {
  computeDeparturePlan,
  formatMinutesToTime,
  getFlightStatusLabel,
  parseTimeToMinutes,
} from '../utils/timing';

interface SearchViewProps {
  trackedFlights: Flight[];
  settings: AppSettings;
  nowMinutes: number;
  onToggleTrackFlight: (flight: Flight) => void;
  onSelectAndViewFlight: (flightId: string) => void;
}

export function SearchView({
  trackedFlights,
  settings,
  nowMinutes,
  onToggleTrackFlight,
  onSelectAndViewFlight,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [airportFilter, setAirportFilter] = useState<'ALL' | 'CDG' | 'ORY'>('ALL');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom flight form state
  const [customCode, setCustomCode] = useState('');
  const [customAirline, setCustomAirline] = useState('Air France');
  const [customOrigin, setCustomOrigin] = useState('BCN');
  const [customDestination, setCustomDestination] = useState<'CDG' | 'ORY'>('CDG');
  const [customTerminal, setCustomTerminal] = useState('2F');
  const [customEta, setCustomEta] = useState(() => formatMinutesToTime(nowMinutes + 80));
  const [liveFlights, setLiveFlights] = useState<Flight[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const catalog = useMemo(() => buildSearchableCatalog(nowMinutes), [nowMinutes]);

  useEffect(() => {
    const trimmed = query.trim().toUpperCase().replace(/\s+/g, '');
    const looksLikeFlightCode = /^[A-Z0-9]{2}\d{1,4}$/.test(trimmed);
    const arrCode = airportFilter !== 'ALL' ? airportFilter : undefined;

    if (!looksLikeFlightCode && !arrCode) {
      setLiveFlights([]);
      setLiveError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearchingLive(true);
      setLiveError(null);
      try {
        const res = await searchLiveFlights({
          flightIata: looksLikeFlightCode ? trimmed : undefined,
          arrIata: !looksLikeFlightCode ? arrCode : undefined,
        });
        if (cancelled) return;
        if (res.source === 'live') {
          setLiveFlights(
            res.flights.map((f) => ({
              ...f,
              travelMinutes:
                f.destinationCode === 'ORY'
                  ? settings.oryTravelMinutes
                  : settings.cdgTravelMinutes,
              transportMode: settings.defaultTransportMode,
              safetyMargin: settings.defaultMargin,
            }))
          );
        } else {
          setLiveFlights([]);
          if (res.source === 'error' && res.error) {
            setLiveError(res.error);
          }
        }
      } catch {
        if (!cancelled) {
          setLiveFlights([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingLive(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    query,
    airportFilter,
    settings.oryTravelMinutes,
    settings.cdgTravelMinutes,
    settings.defaultTransportMode,
    settings.defaultMargin,
  ]);

  const trackedIds = useMemo(
    () => new Set(trackedFlights.map((f) => f.id)),
    [trackedFlights]
  );

  const filteredCatalog = useMemo(() => {
    if (liveFlights.length > 0) {
      return liveFlights;
    }
    const q = query.trim().toLowerCase();
    return catalog.filter((flight) => {
      if (airportFilter !== 'ALL' && flight.destinationCode !== airportFilter) {
        return false;
      }
      if (!q) return true;
      return (
        flight.flightNumber.toLowerCase().includes(q) ||
        flight.airline.toLowerCase().includes(q) ||
        flight.originCode.toLowerCase().includes(q) ||
        flight.originCity.toLowerCase().includes(q) ||
        flight.destinationCode.toLowerCase().includes(q)
      );
    });
  }, [liveFlights, catalog, query, airportFilter]);

  function handleAddCustomFlight(e: FormEvent) {
    e.preventDefault();
    const cleaned = customCode.trim().toUpperCase();
    if (!cleaned) return;

    const travelMins =
      customDestination === 'ORY' ? settings.oryTravelMinutes : settings.cdgTravelMinutes;

    const newFlight: Flight = {
      id: `custom-${cleaned.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      flightNumber: cleaned,
      airline: customAirline.trim() || 'Compagnie aérienne',
      originCode: customOrigin.trim().toUpperCase().slice(0, 3) || 'MRS',
      originCity: customOrigin.trim().toUpperCase() || 'Marseille',
      destinationCode: customDestination,
      destinationCity: customDestination === 'ORY' ? 'Paris Orly' : 'Paris Roissy',
      terminal: customTerminal.trim() || '2F',
      gate: 'Porte attribuée',
      baggageClaim: 'Tapis à venir',
      aircraft: 'Airbus A320',
      departureTime: formatMinutesToTime(parseTimeToMinutes(customEta) - 105),
      scheduledArrivalTime: customEta,
      estimatedArrivalTime: customEta,
      delayMinutes: 0,
      status: 'on_time',
      progressPercent: 50,
      travelMinutes: travelMins,
      transportMode: settings.defaultTransportMode,
      safetyMargin: settings.defaultMargin,
      lastUpdatedMinutesAgo: 0,
    };

    onToggleTrackFlight(newFlight);
    setCustomCode('');
    setShowCustomForm(false);
    onSelectAndViewFlight(newFlight.id);
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Rechercher un vol
            </h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Numéro de vol, compagnie ou aéroport de provenance
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomForm((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {showCustomForm ? 'close' : 'edit'}
            </span>
            <span>{showCustomForm ? 'Fermer' : 'Vol manuel'}</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <span
            className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex. AF 1427, Lufthansa, Madrid, LHR..."
            aria-label="Rechercher un vol"
            className="w-full h-11 pl-11 pr-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </div>

        {/* Airport Filter Segmented Controls */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5" role="group" aria-label="Filtrer par aéroport d'arrivée">
            {(['ALL', 'CDG', 'ORY'] as const).map((code) => {
              const active = airportFilter === code;
              const label = code === 'ALL' ? 'Tous les vols' : `Arrivée ${code}`;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setAirportFilter(code)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {isSearchingLive
              ? 'Recherche en cours...'
              : `${filteredCatalog.length} résultat${filteredCatalog.length > 1 ? 's' : ''}`}
          </span>
        </div>

        {liveError && (
          <p className="text-[12px] text-light-error dark:text-dark-error">{liveError}</p>
        )}

        {/* Custom Flight Form */}
        {showCustomForm && (
          <form
            onSubmit={handleAddCustomFlight}
            className="mt-1 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <div className="flex flex-col gap-1">
              <label
                htmlFor="custom-code"
                className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Numéro de vol *
              </label>
              <input
                id="custom-code"
                required
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Ex. AF 1143"
                className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="custom-airline"
                className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Compagnie
              </label>
              <input
                id="custom-airline"
                value={customAirline}
                onChange={(e) => setCustomAirline(e.target.value)}
                className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="custom-origin"
                className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Départ (code IATA)
              </label>
              <input
                id="custom-origin"
                maxLength={3}
                value={customOrigin}
                onChange={(e) => setCustomOrigin(e.target.value.toUpperCase())}
                className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="custom-dest"
                  className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Arrivée
                </label>
                <select
                  id="custom-dest"
                  value={customDestination}
                  onChange={(e) => setCustomDestination(e.target.value as 'CDG' | 'ORY')}
                  className="h-10 px-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="CDG">CDG</option>
                  <option value="ORY">ORY</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="custom-term"
                  className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Terminal
                </label>
                <input
                  id="custom-term"
                  value={customTerminal}
                  onChange={(e) => setCustomTerminal(e.target.value)}
                  className="h-10 px-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="custom-eta"
                className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Heure d’atterrissage prévue
              </label>
              <input
                id="custom-eta"
                type="time"
                value={customEta}
                onChange={(e) => setCustomEta(e.target.value)}
                className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Ajouter et suivre ce vol
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Results List */}
      <section aria-label="Résultats de recherche" className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredCatalog.length === 0 ? (
          <div className="col-span-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 text-center">
            <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aucun vol correspondant à « {query} ». Utilise « Vol manuel » pour l’ajouter.
            </p>
          </div>
        ) : (
          filteredCatalog.map((catalogFlight) => {
            const isTracked = trackedIds.has(catalogFlight.id);
            const trackedVersion =
              trackedFlights.find((f) => f.id === catalogFlight.id) ?? {
                ...catalogFlight,
                travelMinutes:
                  catalogFlight.destinationCode === 'ORY'
                    ? settings.oryTravelMinutes
                    : settings.cdgTravelMinutes,
                transportMode: settings.defaultTransportMode,
                safetyMargin: settings.defaultMargin,
              };
            const plan = computeDeparturePlan(trackedVersion, nowMinutes);
            const statusInfo = getFlightStatusLabel(catalogFlight);

            const badgeClass =
              statusInfo.tone === 'warning'
                ? 'bg-warning-container text-on-warning-container dark:bg-dark-secondary-container/25 dark:text-dark-secondary'
                : 'bg-success-container text-on-success-container dark:bg-emerald-950/60 dark:text-emerald-300';

            return (
              <div
                key={catalogFlight.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[15px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                        {catalogFlight.flightNumber}
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {catalogFlight.airline}
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface mt-1">
                      {catalogFlight.originCity} ({catalogFlight.originCode}) → {catalogFlight.destinationCode} T
                      {catalogFlight.terminal.replace('T', '')}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badgeClass}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    ETA <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">{catalogFlight.estimatedArrivalTime}</span> · Départ à{' '}
                    <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {plan.recommendedDepartureTime}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isTracked && (
                      <button
                        type="button"
                        onClick={() => onSelectAndViewFlight(catalogFlight.id)}
                        className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                      >
                        Voir
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleTrackFlight(trackedVersion)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                        isTracked
                          ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                          : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        {isTracked ? 'check' : 'add'}
                      </span>
                      <span>{isTracked ? 'Suivi' : 'Suivre'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
