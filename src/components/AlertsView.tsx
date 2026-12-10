import { AlertRule, FlightAlertItem } from '../types/flight';

interface AlertsViewProps {
  rules: AlertRule[];
  alerts: FlightAlertItem[];
  onToggleRule: (ruleId: string) => void;
  onMarkAllRead: () => void;
  onMarkAlertRead: (alertId: string) => void;
  onTriggerTestAlert: () => void;
}

export function AlertsView({
  rules,
  alerts,
  onToggleRule,
  onMarkAllRead,
  onMarkAlertRead,
  onTriggerTestAlert,
}: AlertsViewProps) {
  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Notification Rules */}
      <section className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-4 h-fit">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Rappels automatiques
            </h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Reste informé sans surveiller l’horloge
            </p>
          </div>
          <button
            type="button"
            onClick={onTriggerTestAlert}
            className="px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tester un rappel
          </button>
        </div>

        <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          {rules.map((rule) => (
            <div key={rule.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {rule.title}
                </span>
                <span className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {rule.description}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={rule.title}
                onClick={() => onToggleRule(rule.id)}
                className={`relative w-12 h-7 rounded-full transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  rule.enabled
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white dark:bg-dark-on-primary transition-transform duration-150 ${
                    rule.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Alert History */}
      <section className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Activité récente
            </h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-[11px] font-semibold tabular-nums">
                {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Tout marquer comme lu
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {alerts.map((alert) => {
            const severityBadge =
              alert.severity === 'warning'
                ? 'bg-warning-container text-on-warning-container dark:bg-dark-secondary-container/25 dark:text-dark-secondary'
                : alert.severity === 'success'
                  ? 'bg-success-container text-on-success-container dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-light-surface-container text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface';

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onMarkAlertRead(alert.id)}
                className={`w-full text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                  alert.read
                    ? 'bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 border-light-outline-variant/60 dark:border-dark-outline-variant/60'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-light-primary dark:text-dark-primary">
                      {alert.flightNumber}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${severityBadge}`}>
                      {alert.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {alert.timestamp}
                  </span>
                </div>
                <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {alert.message}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
