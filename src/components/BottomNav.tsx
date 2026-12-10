import { TabId } from '../types/flight';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  unreadAlertsCount: number;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'suivi', label: 'Suivi', icon: 'flight_land' },
  { id: 'rechercher', label: 'Rechercher', icon: 'search' },
  { id: 'alertes', label: 'Alertes', icon: 'notifications' },
  { id: 'reglages', label: 'Réglages', icon: 'tune' },
];

export function BottomNav({ activeTab, onSelectTab, unreadAlertsCount }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigation mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-4 py-1.5 grid grid-cols-4 gap-1"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
              isActive
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <span className="relative inline-flex items-center justify-center">
              <span
                className={`material-symbols-outlined text-[22px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              {tab.id === 'alertes' && unreadAlertsCount > 0 && (
                <span
                  aria-label={`${unreadAlertsCount} alerte non lue`}
                  className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums"
                >
                  {unreadAlertsCount}
                </span>
              )}
            </span>
            <span className="text-[11px] leading-[14px] tracking-[0.2px] font-semibold whitespace-nowrap">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
