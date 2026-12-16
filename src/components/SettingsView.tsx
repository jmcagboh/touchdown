import { AppSettings, MarginOption, TransportMode } from '../types/flight';
import { DEFAULT_SETTINGS } from '../data/flights';
import { formatMinutesToTime } from '../utils/timing';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetAll,
}: SettingsViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Appearance & Travel Defaults */}
      <section className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-5">
        <div>
          <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Réglages
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Préférences d’affichage et temps de trajet par défaut
          </p>
        </div>

        {/* Theme Switch */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface block">
              Apparence
            </span>
            <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Basculer entre thème clair et sombre
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(['light', 'dark'] as const).map((themeOpt) => {
              const active = settings.theme === themeOpt;
              return (
                <button
                  key={themeOpt}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: themeOpt })}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {themeOpt === 'light' ? 'Clair' : 'Sombre'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Default Transport Mode */}
        <div className="flex flex-col gap-2 pb-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Mode de transport favori
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'car', label: 'Voiture', icon: 'directions_car' },
                { id: 'motorbike_taxi', label: 'Zémidjan', icon: 'two_wheeler' },
                { id: 'taxi', label: 'Taxi', icon: 'local_taxi' },
                { id: 'transit', label: 'Transport public', icon: 'train' },
              ] as { id: TransportMode; label: string; icon: string }[]
            ).map((mode) => {
              const active = settings.defaultTransportMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultTransportMode: mode.id })}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-[12px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {mode.icon}
                  </span>
                  <span className="whitespace-nowrap">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pickup Airport & Default Travel Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pickup-airport-code"
              className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              Aéroport de prise en charge (code IATA)
            </label>
            <input
              id="pickup-airport-code"
              type="text"
              maxLength={3}
              pattern="[A-Za-z]{3}"
              value={settings.pickupAirportCode}
              onChange={(e) => {
                const code = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
                onUpdateSettings({
                  pickupAirportCode: code,
                  pickupAirportName:
                    code === 'LFW' ? DEFAULT_SETTINGS.pickupAirportName : code,
                });
              }}
              onBlur={() => {
                if (!/^[A-Z]{3}$/.test(settings.pickupAirportCode)) {
                  onUpdateSettings({
                    pickupAirportCode: DEFAULT_SETTINGS.pickupAirportCode,
                    pickupAirportName: DEFAULT_SETTINGS.pickupAirportName,
                  });
                }
              }}
              className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[14px] text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pickup-airport-name"
              className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              Nom de l’aéroport
            </label>
            <input
              id="pickup-airport-name"
              type="text"
              value={settings.pickupAirportName}
              onChange={(e) => onUpdateSettings({ pickupAirportName: e.target.value })}
              className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="default-travel-time"
              className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              Temps de trajet estimé vers {settings.pickupAirportCode || 'l’aéroport'} (min)
            </label>
            <input
              id="default-travel-time"
              type="number"
              min={5}
              max={300}
              value={settings.defaultTravelMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  defaultTravelMinutes: Math.max(
                    5,
                    Math.min(300, Number(e.target.value) || DEFAULT_SETTINGS.defaultTravelMinutes)
                  ),
                })
              }
              className="h-10 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[14px] text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
          </div>
        </div>

        {/* Default Margin */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Marge de sécurité par défaut
          </span>
          <div className="flex items-center gap-1.5">
            {([10, 15, 30] as MarginOption[]).map((margin) => {
              const active = settings.defaultMargin === margin;
              return (
                <button
                  key={margin}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultMargin: margin })}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold tabular-nums cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {margin} min
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clock Simulation & Reset */}
      <section className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-5 h-fit">
        <div>
          <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Horloge de suivi
          </h2>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Heure locale de l’aéroport suivi quand son fuseau est connu, avec un mode simulé pour tester les transitions.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Source de l’heure
          </span>
          <div className="flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(
              [
                { id: 'realtime', label: 'Réelle' },
                { id: 'simulated', label: 'Simulée' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ clockMode: opt.id })}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                  settings.clockMode === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {settings.clockMode === 'simulated' && (
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Heure simulée actuelle
              </span>
              <span className="font-mono text-[18px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                {formatMinutesToTime(settings.simulatedNowMinutes)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    simulatedNowMinutes: settings.simulatedNowMinutes + 5,
                  })
                }
                className="px-3 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold cursor-pointer"
              >
                +5 min
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    simulatedNowMinutes: settings.simulatedNowMinutes + 15,
                  })
                }
                className="px-3 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold cursor-pointer"
              >
                +15 min
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    simulatedNowMinutes: 17 * 60 + 34,
                  })
                }
                className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Réinitialiser 17:34
              </button>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between gap-3">
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Restaurer les vols et alertes d’origine
          </span>
          <button
            type="button"
            onClick={onResetAll}
            className="px-3.5 py-2 rounded-full border border-light-error/40 dark:border-dark-error/40 text-[12px] font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30 cursor-pointer shrink-0"
          >
            Réinitialiser
          </button>
        </div>
      </section>
    </div>
  );
}
