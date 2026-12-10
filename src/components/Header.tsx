import { TabId } from '../types/flight';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenSearch: () => void;
  unreadAlertsCount: number;
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'suivi', label: 'Suivi' },
  { id: 'rechercher', label: 'Rechercher' },
  { id: 'alertes', label: 'Alertes' },
  { id: 'reglages', label: 'Réglages' },
];

export function Header({
  activeTab,
  onSelectTab,
  onOpenSearch,
  unreadAlertsCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-5xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => onSelectTab('suivi')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-lg"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              flight_land
            </span>
          </span>
          <span className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Touchdown
          </span>
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded ${
                  isActive
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'alertes' && unreadAlertsCount > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] tabular-nums text-light-secondary dark:text-dark-secondary">
                    ({unreadAlertsCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-light-primary dark:bg-dark-primary"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] leading-[14px] tracking-[0.4px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out hover:bg-light-primary-container dark:hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>Suivre un vol</span>
        </button>
      </div>
    </header>
  );
}
