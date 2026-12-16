import { FormEvent, useEffect, useMemo, useState } from 'react';
import { buildSearchableCatalog } from '../data/flights';
import { searchLiveFlights } from '../services/flightApi';
import { AppSettings, Flight } from '../types/flight';
import {
  computeDeparturePlan,
  formatMinutesToTime,
  getFlightStatusLabel,
  getRealNowMinutes,
  parseTimeToMinutes,
} from '../utils/timing';

interface SearchViewProps {
  trackedFlights: Flight[];
  settings: AppSettings;
  nowMinutes: number;
  clockMode: AppSettings['clockMode'];
  onToggleTrackFlight: (flight: Flight) => void;
  onSelectAndViewFlight: (flightId: string) => void;
}

export function SearchView({
  trackedFlights,
  settings,
  nowMinutes,
  clockMode,
  onToggleTrackFlight,
  onSelectAndViewFlight,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [airportFilter, setAirportFilter] = useState(settings.pickupAirportCode);
  const [showAllAirports, setShowAllAirports] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom flight form state
  const [customCode, setCustomCode] = useState('');
  const [customAirline, setCustomAirline] = useState('Vol de démonstration');
  const [customOrigin, setCustomOrigin] = useState('ACC');
  const [customDestinationCode, setCustomDestinationCode] = useState(settings.pickupAirportCode);
  const [customDestinationName, setCustomDestinationName] = useState(settings.pickupAirportName);
  const [customTerminal, setCustomTerminal] = useState('1');
  const [customEta, setCustomEta] = useState(() => formatMinutesToTime(nowMinutes + 80));
  const [liveFlights, setLiveFlights] = useState<Flight[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const catalog = useMemo(() => buildSearchableCatalog(nowMinutes), [nowMinutes]);

  useEffect(() => {
    const trimmed = query.trim().toUpperCase().replace(/\s+/g, '');
    const looksLikeFlightCode = /^[A-Z0-9]{2}\d{1,4}$/.test(trimmed);
    const arrCode = airportFilter.trim().toUpperCase();
    const hasValidAirportCode = /^[A-Z]{3}$/.test(arrCode);

    if (!looksLikeFlightCode && (showAllAirports || !hasValidAirportCode)) {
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
          arrIata: !looksLikeFlightCode && !showAllAirports ? arrCode : undefined,
        });
        if (cancelled) return;
        if (res.source === 'live') {
          setLiveFlights(
            res.flights.map((f) => ({
              ...f,
              travelMinutes: settings.defaultTravelMinutes,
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
    showAllAirports,
    settings.defaultTravelMinutes,
    settings.defaultTransportMode,
    settings.defaultMargin,
  ]);

  const trackedIds = useMemo(
    () => new Set(trackedFlights.map((f) => f.id)),
    [trackedFlights]
  );

  const filteredCatalog = useMemo(() => {
    if (liveFlights.length > 0) {
      const q = query.trim().toLowerCase();
      return liveFlights.filter(
        (flight) =>
          (showAllAirports || flight.destinationCode === airportFilter.toUpperCase()) &&
          (!q ||
            flight.flightNumber.toLowerCase().includes(q) ||
            flight.airline.toLowerCase().includes(q) ||
            flight.originCode.toLowerCase().includes(q) ||
            flight.originCity.toLowerCase().includes(q) ||
            flight.destinationCode.toLowerCase().includes(q) ||
            flight.destinationCity.toLowerCase().includes(q))
      );
    }
    const q = query.trim().toLowerCase();
    return catalog.filter((flight) => {
      if (!showAllAirports && flight.destinationCode !== airportFilter.toUpperCase()) {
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
  }, [liveFlights, catalog, query, airportFilter, showAllAirports]);

  function handleAddCustomFlight(e: FormEvent) {
    e.preventDefault();
    const cleaned = customCode.trim().toUpperCase();
    const destinationCode = customDestinationCode.trim().toUpperCase();
    if (!cleaned || !/^[A-Z]{3}$/.test(destinationCode)) return;

    const newFlight: Flight = {
      id: `custom-${cleaned.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      flightNumber: cleaned,
      airline: customAirline.trim() || 'Compagnie aérienne',
      originCode: customOrigin.trim().toUpperCase().slice(0, 3) || 'ACC',
      originCity: customOrigin.trim().toUpperCase() || 'Accra',
      destinationCode,
      destinationCity: customDestinationName.trim() || destinationCode,
      destinationTimeZone: destinationCode === 'LFW' ? 'Africa/Lome' : undefined,
      terminal: customTerminal.trim() || '—',
      gate: 'Porte attribuée',
      baggageClaim: 'Tapis à venir',
      aircraft: 'À préciser',
      departureTime: formatMinutesToTime(parseTimeToMinutes(customEta) - 105),
      scheduledArrivalTime: customEta,
      estimatedArrivalTime: customEta,
      delayMinutes: 0,
      status: 'on_time',
      progressPercent: 50,
      travelMinutes: settings.defaultTravelMinutes,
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
              Recherche internationale par numéro, compagnie ou code IATA d’arrivée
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
            placeholder="Ex. AF 1427, Lufthansa, Accra, ACC..."
            aria-label="Rechercher un vol"
            className="w-full h-11 pl-11 pr-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </div>

        {/* Arrival Airport Filter */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <label htmlFor="arrival-airport-filter" className="text-[12px] font-semibold">
              Arrivée (code IATA)
            </label>
            <input
              id="arrival-airport-filter"
              type="text"
              value={airportFilter}
              maxLength={3}
              pattern="[A-Za-z]{3}"
              aria-label="Filtrer par code IATA d’arrivée"
              onChange={(e) => {
                setAirportFilter(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3));
                setShowAllAirports(false);
              }}
              className="w-16 h-9 px-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[13px] text-light-on-surface dark:text-dark-on-surface text-center"
            />
            <button
              type="button"
              aria-pressed={showAllAirports}
              onClick={() => setShowAllAirports(true)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                showAllAirports
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              Tous les aéroports
            </button>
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
                placeholder="Ex. votre numéro de vol"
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
                  htmlFor="custom-dest-code"
                  className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Arrivée (code IATA) *
                </label>
                <input
                  id="custom-dest-code"
                  type="text"
                  required
                  value={customDestinationCode}
                  maxLength={3}
                  pattern="[A-Za-z]{3}"
                  onChange={(e) => {
                    const code = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
                    setCustomDestinationCode(code);
                    setCustomDestinationName(
                      code === settings.pickupAirportCode
                        ? settings.pickupAirportName
                        : code
                    );
                  }}
                  className="h-10 px-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface"
                />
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
                htmlFor="custom-dest-name"
                className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Ville ou nom de l’aéroport
              </label>
              <input
                id="custom-dest-name"
                value={customDestinationName}
                onChange={(e) => setCustomDestinationName(e.target.value)}
                placeholder={customDestinationCode || 'Ville ou aéroport'}
                className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface"
              />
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
                travelMinutes: settings.defaultTravelMinutes,
                transportMode: settings.defaultTransportMode,
                safetyMargin: settings.defaultMargin,
              };
            const flightNowMinutes =
              clockMode === 'realtime' && catalogFlight.destinationTimeZone
                ? getRealNowMinutes(catalogFlight.destinationTimeZone)
                : nowMinutes;
            const plan = computeDeparturePlan(trackedVersion, flightNowMinutes);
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
                      {catalogFlight.originCity} ({catalogFlight.originCode}) →{' '}
                      {catalogFlight.destinationCity} ({catalogFlight.destinationCode})
                      {catalogFlight.terminal !== '—' &&
                        ` · Terminal ${catalogFlight.terminal.replace(/^T/, '')}`}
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
