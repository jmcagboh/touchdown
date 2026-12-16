import { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveFlightCard } from './components/ActiveFlightCard';
import { AlertsView } from './components/AlertsView';
import { BottomNav } from './components/BottomNav';
import { DepartureHeroCard } from './components/DepartureHeroCard';
import { Header } from './components/Header';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { TrackedFlightsList } from './components/TrackedFlightsList';
import { TravelTimeModal } from './components/TravelTimeModal';
import {
  buildInitialAlerts,
  buildInitialTrackedFlights,
  DEFAULT_ALERT_RULES,
  DEFAULT_SETTINGS,
} from './data/flights';
import { fetchLiveFlightStatus } from './services/flightApi';
import {
  AlertRule,
  AppSettings,
  Flight,
  FlightAlertItem,
  MarginOption,
  TabId,
  TransportMode,
} from './types/flight';
import { computeDeparturePlan, formatMinutesToTime, getRealNowMinutes } from './utils/timing';

const STORAGE_KEYS = {
  flights: 'touchdown_tracked_flights_v2',
  activeFlightId: 'touchdown_active_flight_v2',
  rules: 'touchdown_alert_rules_v2',
  alerts: 'touchdown_alerts_v2',
  settings: 'touchdown_settings_v2',
  splashSeen: 'touchdown_splash_seen_v1',
};

const LEGACY_DEMO_FLIGHT_IDS: Record<string, string> = {
  'af-1427': 'sim-101',
  'u2-4812': 'sim-202',
  'af-7621': 'sim-303',
};

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function shouldShowSplash(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.splashSeen) !== 'true';
  } catch {
    return true;
  }
}

function isFlight(value: unknown): value is Flight {
  if (!value || typeof value !== 'object') return false;
  const flight = value as Partial<Flight>;
  return (
    typeof flight.id === 'string' &&
    typeof flight.flightNumber === 'string' &&
    typeof flight.estimatedArrivalTime === 'string'
  );
}

function loadFlights(): Flight[] {
  const initialFlights = () => buildInitialTrackedFlights(getRealNowMinutes('Africa/Lome'));
  const value = loadFromStorage<unknown>(STORAGE_KEYS.flights, initialFlights);
  if (!Array.isArray(value)) return initialFlights();
  const flights = value.filter(isFlight);
  if (!flights.some((flight) => flight.id in LEGACY_DEMO_FLIGHT_IDS)) return flights;
  return [
    ...flights.filter((flight) => !(flight.id in LEGACY_DEMO_FLIGHT_IDS)),
    ...initialFlights(),
  ];
}

function loadActiveFlightId(): string {
  const value = loadFromStorage(STORAGE_KEYS.activeFlightId, () => 'sim-101');
  return LEGACY_DEMO_FLIGHT_IDS[value] ?? value;
}

function loadAlertRules(): AlertRule[] {
  const value = loadFromStorage<unknown>(STORAGE_KEYS.rules, () => DEFAULT_ALERT_RULES);
  return Array.isArray(value) &&
    value.every(
      (rule) =>
        rule &&
        typeof rule === 'object' &&
        typeof (rule as Partial<AlertRule>).id === 'string' &&
        typeof (rule as Partial<AlertRule>).title === 'string' &&
        typeof (rule as Partial<AlertRule>).enabled === 'boolean'
    )
    ? (value as AlertRule[])
    : DEFAULT_ALERT_RULES;
}

function loadAlerts(): FlightAlertItem[] {
  const initialAlerts = () => buildInitialAlerts(getRealNowMinutes('Africa/Lome'));
  const value = loadFromStorage<unknown>(STORAGE_KEYS.alerts, initialAlerts);
  if (
    !Array.isArray(value) ||
    !value.every(
      (alert) =>
        alert &&
        typeof alert === 'object' &&
        typeof (alert as Partial<FlightAlertItem>).id === 'string' &&
        typeof (alert as Partial<FlightAlertItem>).flightNumber === 'string' &&
        typeof (alert as Partial<FlightAlertItem>).read === 'boolean'
    )
  ) {
    return initialAlerts();
  }
  const oldDemoAlerts = new Set(['alert-1', 'alert-2', 'alert-3']);
  if (!value.some((alert) => oldDemoAlerts.has((alert as FlightAlertItem).id))) {
    return value as FlightAlertItem[];
  }
  return [
    ...initialAlerts(),
    ...value.filter((alert) => !oldDemoAlerts.has((alert as FlightAlertItem).id)),
  ];
}

function loadSettings(): AppSettings {
  const value = loadFromStorage<unknown>(STORAGE_KEYS.settings, () => DEFAULT_SETTINGS);
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS;
  const settings = value as Partial<AppSettings>;
  const defaultTransportMode =
    settings.defaultTransportMode === 'car' ||
    settings.defaultTransportMode === 'transit' ||
    settings.defaultTransportMode === 'taxi' ||
    settings.defaultTransportMode === 'motorbike_taxi'
      ? settings.defaultTransportMode
      : DEFAULT_SETTINGS.defaultTransportMode;
  return {
    theme: settings.theme === 'dark' ? 'dark' : DEFAULT_SETTINGS.theme,
    defaultMargin: [10, 15, 30].includes(settings.defaultMargin as MarginOption)
      ? (settings.defaultMargin as MarginOption)
      : DEFAULT_SETTINGS.defaultMargin,
    defaultTransportMode,
    pickupAirportCode:
      typeof settings.pickupAirportCode === 'string' &&
      /^[A-Z]{3}$/.test(settings.pickupAirportCode)
        ? settings.pickupAirportCode
        : DEFAULT_SETTINGS.pickupAirportCode,
    pickupAirportName:
      typeof settings.pickupAirportName === 'string' && settings.pickupAirportName.trim()
        ? settings.pickupAirportName.trim()
        : DEFAULT_SETTINGS.pickupAirportName,
    defaultTravelMinutes:
      typeof settings.defaultTravelMinutes === 'number' &&
      Number.isFinite(settings.defaultTravelMinutes)
        ? Math.max(5, Math.min(300, settings.defaultTravelMinutes))
        : DEFAULT_SETTINGS.defaultTravelMinutes,
    clockMode: settings.clockMode === 'simulated' ? 'simulated' : 'realtime',
    simulatedNowMinutes:
      typeof settings.simulatedNowMinutes === 'number' &&
      Number.isFinite(settings.simulatedNowMinutes)
        ? settings.simulatedNowMinutes
        : DEFAULT_SETTINGS.simulatedNowMinutes,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('suivi');
  const [trackedFlights, setTrackedFlights] = useState<Flight[]>(loadFlights);
  const [activeFlightId, setActiveFlightId] = useState<string>(loadActiveFlightId);
  const [alertRules, setAlertRules] = useState<AlertRule[]>(loadAlertRules);
  const [alerts, setAlerts] = useState<FlightAlertItem[]>(loadAlerts);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [showSplash, setShowSplash] = useState(shouldShowSplash);

  const [realNowMinutes, setRealNowMinutes] = useState<number>(() =>
    getRealNowMinutes(settings.pickupAirportCode === 'LFW' ? 'Africa/Lome' : undefined)
  );
  const [isTravelModalOpen, setIsTravelModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [refreshingFlightId, setRefreshingFlightId] = useState<string | null>(null);
  const departureAlertsSent = useRef(new Set<string>());
  const nowMinutes =
    settings.clockMode === 'realtime' ? realNowMinutes : settings.simulatedNowMinutes;

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.flights, JSON.stringify(trackedFlights));
    } catch {
      // Ignore storage quota errors
    }
  }, [trackedFlights]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeFlightId, JSON.stringify(activeFlightId));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeFlightId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(alertRules));
    } catch {
      // Ignore storage quota errors
    }
  }, [alertRules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts));
    } catch {
      // Ignore storage quota errors
    }
  }, [alerts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Real-time clock refresh every 30s
  useEffect(() => {
    const timeZone = settings.pickupAirportCode === 'LFW' ? 'Africa/Lome' : undefined;
    setRealNowMinutes(getRealNowMinutes(timeZone));
    const interval = window.setInterval(() => {
      setRealNowMinutes(getRealNowMinutes(timeZone));
    }, 30000);
    return () => window.clearInterval(interval);
  }, [settings.pickupAirportCode]);

  useEffect(() => {
    if (!trackedFlights.some((flight) => flight.id === activeFlightId) && trackedFlights[0]) {
      setActiveFlightId(trackedFlights[0].id);
    }
  }, [activeFlightId, trackedFlights]);

  useEffect(() => {
    const departuresEnabled = alertRules.some(
      (rule) => rule.id === 'rule-depart' && rule.enabled
    );
    if (!departuresEnabled) return;

    for (const flight of trackedFlights) {
      const flightNowMinutes =
        settings.clockMode === 'realtime' && flight.destinationTimeZone
          ? getRealNowMinutes(flight.destinationTimeZone)
          : nowMinutes;
      const plan = computeDeparturePlan(flight, flightNowMinutes);
      const key = `${flight.id}-${plan.recommendedDepartureMinutes}`;
      if (
        flight.status !== 'landed' &&
        plan.minutesUntilDeparture >= 0 &&
        plan.minutesUntilDeparture <= 10 &&
        !departureAlertsSent.current.has(key)
      ) {
        departureAlertsSent.current.add(key);
        setAlerts((previous) => [
          {
            id: `alert-depart-${key}-${Date.now()}`,
            flightNumber: flight.flightNumber,
            title: 'Rappel avant le départ',
            message: `Prépare-toi à partir à ${plan.recommendedDepartureTime} pour rejoindre l’aéroport ${flight.destinationCode}.`,
            timestamp: formatMinutesToTime(flightNowMinutes),
            severity: 'warning',
            read: false,
          },
          ...previous,
        ]);
      }
    }
  }, [alertRules, nowMinutes, settings.clockMode, trackedFlights]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const activeFlight = useMemo(() => {
    return (
      trackedFlights.find((f) => f.id === activeFlightId) ?? trackedFlights[0] ?? null
    );
  }, [trackedFlights, activeFlightId]);

  const unreadAlertsCount = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  function showToast(msg: string) {
    setToastMessage(msg);
  }

  function handleDismissSplash() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.splashSeen, 'true');
    } catch {
      // Continue even if the browser blocks storage.
    }
    setShowSplash(false);
  }

  function handleChangeMargin(margin: MarginOption) {
    if (!activeFlight) return;
    setTrackedFlights((prev) =>
      prev.map((f) => (f.id === activeFlight.id ? { ...f, safetyMargin: margin } : f))
    );
  }

  function handleSaveTravelTime(travelMinutes: number, transportMode: TransportMode) {
    if (!activeFlight) return;
    setTrackedFlights((prev) =>
      prev.map((f) =>
        f.id === activeFlight.id ? { ...f, travelMinutes, transportMode } : f
      )
    );
    setIsTravelModalOpen(false);
    showToast(`Trajet mis à jour (${travelMinutes} min)`);
  }

  async function handleRefreshFlight(flightId: string) {
    const target = trackedFlights.find((f) => f.id === flightId);
    if (!target || refreshingFlightId) return;

    setRefreshingFlightId(flightId);
    try {
      const liveUpdate = await fetchLiveFlightStatus(target.flightNumber);
      const targetNowMinutes =
        settings.clockMode === 'realtime' && target.destinationTimeZone
          ? getRealNowMinutes(target.destinationTimeZone)
          : nowMinutes;

      setTrackedFlights((prev) =>
        prev.map((f) => {
          if (f.id !== flightId) return f;
          if (liveUpdate) {
            return {
              ...liveUpdate,
              id: f.id,
              travelMinutes: f.travelMinutes,
              transportMode: f.transportMode,
              safetyMargin: f.safetyMargin,
              lastUpdatedMinutesAgo: 0,
            };
          }
          const nextProgress =
            f.status === 'landed' ? 100 : Math.min(96, f.progressPercent + 2);
          return {
            ...f,
            lastUpdatedMinutesAgo: 0,
            progressPercent: nextProgress,
          };
        })
      );

      if (liveUpdate) {
        const delayChanged =
          Math.abs(liveUpdate.delayMinutes - target.delayMinutes) >= 5;
        const landed = target.status !== 'landed' && liveUpdate.status === 'landed';
        const delayRuleEnabled = alertRules.some(
          (rule) => rule.id === 'rule-delay' && rule.enabled
        );
        const touchdownRuleEnabled = alertRules.some(
          (rule) => rule.id === 'rule-touchdown' && rule.enabled
        );

        if (delayChanged && delayRuleEnabled) {
          setAlerts((previous) => [
            {
              id: `alert-delay-${flightId}-${Date.now()}`,
              flightNumber: target.flightNumber,
              title: 'Changement d’ETA et retard',
              message: `Nouvel ETA à ${liveUpdate.estimatedArrivalTime} (retard de ${liveUpdate.delayMinutes} min).`,
              timestamp: formatMinutesToTime(targetNowMinutes),
              severity: 'warning',
              read: false,
            },
            ...previous,
          ]);
        }
        if (landed && touchdownRuleEnabled) {
          setAlerts((previous) => [
            {
              id: `alert-touchdown-${flightId}-${Date.now()}`,
              flightNumber: target.flightNumber,
              title: 'Confirmation d’atterrissage',
              message: `Le vol ${target.flightNumber} a atterri à ${liveUpdate.destinationCode}.`,
              timestamp: formatMinutesToTime(targetNowMinutes),
              severity: 'success',
              read: false,
            },
            ...previous,
          ]);
        }
      }

      showToast(
        liveUpdate
          ? `Vol ${target.flightNumber} mis à jour en direct`
          : `Vol ${target.flightNumber} actualisé`
      );
    } finally {
      setRefreshingFlightId(null);
    }
  }

  function handleRemoveFlight(flightId: string) {
    const target = trackedFlights.find((f) => f.id === flightId);
    const remaining = trackedFlights.filter((f) => f.id !== flightId);
    setTrackedFlights(remaining);
    if (activeFlightId === flightId && remaining[0]) {
      setActiveFlightId(remaining[0].id);
    }
    if (target) {
      showToast(`${target.flightNumber} retiré du suivi`);
    }
  }

  function handleToggleTrackFlight(flight: Flight) {
    const exists = trackedFlights.some((f) => f.id === flight.id);
    if (exists) {
      handleRemoveFlight(flight.id);
      return;
    }

    setTrackedFlights((prev) => [flight, ...prev]);
    setActiveFlightId(flight.id);
    const flightNowMinutes =
      settings.clockMode === 'realtime' && flight.destinationTimeZone
        ? getRealNowMinutes(flight.destinationTimeZone)
        : nowMinutes;
    const plan = computeDeparturePlan(flight, flightNowMinutes);
    const newAlert: FlightAlertItem = {
      id: `alert-${Date.now()}`,
      flightNumber: flight.flightNumber,
      title: 'Vol suivi ajouté',
      message: `${flight.originCode} → ${flight.destinationCode}. Départ conseillé à ${plan.recommendedDepartureTime}.`,
      timestamp: formatMinutesToTime(flightNowMinutes),
      severity: 'info',
      read: false,
    };
    setAlerts((prev) => [newAlert, ...prev]);
    showToast(`${flight.flightNumber} ajouté à tes vols suivis`);
  }

  function handleSelectAndViewFlight(flightId: string) {
    setActiveFlightId(flightId);
    setActiveTab('suivi');
  }

  function handleToggleRule(ruleId: string) {
    setAlertRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
  }

  function handleMarkAllRead() {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }

  function handleMarkAlertRead(alertId: string) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, read: true } : a))
    );
  }

  function handleTriggerTestAlert() {
    const target = activeFlight ?? trackedFlights[0];
    const flightNumber = target ? target.flightNumber : 'SIM 101';
    const targetNowMinutes =
      target && settings.clockMode === 'realtime' && target.destinationTimeZone
        ? getRealNowMinutes(target.destinationTimeZone)
        : nowMinutes;
    const plan = target ? computeDeparturePlan(target, targetNowMinutes) : null;
    const item: FlightAlertItem = {
      id: `alert-test-${Date.now()}`,
      flightNumber,
      title: 'Rappel de départ',
      message: plan
        ? `Pars à ${plan.recommendedDepartureTime} (${plan.countdownLabel}) pour rejoindre l’aéroport ${target.destinationCode}.`
        : 'Prépare-toi à partir vers le terminal.',
      timestamp: formatMinutesToTime(targetNowMinutes),
      severity: 'warning',
      read: false,
    };
    setAlerts((prev) => [item, ...prev]);
    showToast(`Rappel envoyé pour ${flightNumber}`);
  }

  function handleUpdateSettings(patch: Partial<AppSettings>) {
    const clockModeChanged =
      patch.clockMode !== undefined && patch.clockMode !== settings.clockMode;
    setSettings((prev) => ({ ...prev, ...patch }));

    if (clockModeChanged && patch.clockMode) {
      const targetNow =
        patch.clockMode === 'realtime'
          ? getRealNowMinutes(settings.pickupAirportCode === 'LFW' ? 'Africa/Lome' : undefined)
          : settings.simulatedNowMinutes;
      setTrackedFlights(buildInitialTrackedFlights(targetNow));
      setAlerts(buildInitialAlerts(targetNow));
      setActiveFlightId('sim-101');
    }
  }

  function handleResetAll() {
    const currentNow = getRealNowMinutes('Africa/Lome');
    setTrackedFlights(buildInitialTrackedFlights(currentNow));
    setActiveFlightId('sim-101');
    setAlertRules(DEFAULT_ALERT_RULES);
    setAlerts(buildInitialAlerts(currentNow));
    setSettings(DEFAULT_SETTINGS);
    showToast('Données synchronisées sur l’heure actuelle');
  }

  if (showSplash) {
    return (
      <SplashScreen
        airportCode={settings.pickupAirportCode}
        airportName={settings.pickupAirportName}
        onContinue={handleDismissSplash}
      />
    );
  }

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSearch={() => setActiveTab('rechercher')}
        unreadAlertsCount={unreadAlertsCount}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-10">
        {activeTab === 'suivi' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
            {/* Primary Column: Decision Hero + Active Flight */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {activeFlight ? (
                <>
                  <DepartureHeroCard
                    flight={activeFlight}
                    nowMinutes={nowMinutes}
                    clockMode={settings.clockMode}
                    onChangeMargin={handleChangeMargin}
                    onEditTravelTime={() => setIsTravelModalOpen(true)}
                  />
                  <ActiveFlightCard
                    flight={activeFlight}
                    onRefreshFlight={handleRefreshFlight}
                    onRemoveFlight={handleRemoveFlight}
                    canRemove={trackedFlights.length > 0}
                    isRefreshing={refreshingFlightId === activeFlight.id}
                  />
                </>
              ) : (
                <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 text-center flex flex-col items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  >
                    flight_land
                  </span>
                  <h1 className="font-headline text-[20px] font-semibold">
                    Aucun vol actif
                  </h1>
                  <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                    Ajoute un vol à suivre pour calculer automatiquement l’heure de départ idéale.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('rechercher')}
                    className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer"
                  >
                    Suivre un vol
                  </button>
                </section>
              )}
            </div>

            {/* Secondary Column: Tracked Flights List */}
            <div className="lg:col-span-5">
              <TrackedFlightsList
                flights={trackedFlights}
                activeFlightId={activeFlight?.id ?? ''}
                nowMinutes={nowMinutes}
                clockMode={settings.clockMode}
                onSelectFlight={(id) => setActiveFlightId(id)}
                onOpenSearch={() => setActiveTab('rechercher')}
              />
            </div>
          </div>
        )}

        {activeTab === 'rechercher' && (
          <SearchView
            trackedFlights={trackedFlights}
            settings={settings}
            nowMinutes={nowMinutes}
            clockMode={settings.clockMode}
            onToggleTrackFlight={handleToggleTrackFlight}
            onSelectAndViewFlight={handleSelectAndViewFlight}
          />
        )}

        {activeTab === 'alertes' && (
          <AlertsView
            rules={alertRules}
            alerts={alerts}
            onToggleRule={handleToggleRule}
            onMarkAllRead={handleMarkAllRead}
            onMarkAlertRead={handleMarkAlertRead}
            onTriggerTestAlert={handleTriggerTestAlert}
          />
        )}

        {activeTab === 'reglages' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlertsCount={unreadAlertsCount}
      />

      {isTravelModalOpen && activeFlight && (
        <TravelTimeModal
          flight={activeFlight}
          onClose={() => setIsTravelModalOpen(false)}
          onSave={handleSaveTravelTime}
        />
      )}

      {/* Subtle Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface text-[13px] font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
