import type { CockpitAlertState, NavTab } from '../types/cockpit';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  alertState: CockpitAlertState;
}

export function BottomNav({ activeTab, onSelectTab, alertState }: BottomNavProps) {
  const isCritical = alertState === 'critical';

  const tabs: { id: NavTab; label: string; icon: string }[] = [
    {
      id: 'survie',
      label: 'SURVIE',
      icon: isCritical ? 'warning' : 'explore',
    },
    {
      id: 'paquetage',
      label: 'PAQUETAGE',
      icon: 'checklist',
    },
    {
      id: 'star-cmd',
      label: 'STAR CMD',
      icon: 'satellite_alt',
    },
  ];

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 bg-light-surface-container dark:bg-dark-surface-container border-t border-light-outline dark:border-dark-outline px-gutter-md py-gutter-sm"
      aria-label="Navigation principale"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 gap-gutter-sm">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const useErrorAccent = tab.id === 'survie' && isCritical;

          let tabClasses =
            'min-h-12 px-2 py-1.5 rounded flex flex-col items-center justify-center gap-1 transition-colors duration-state-change cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ';

          if (isActive && useErrorAccent) {
            tabClasses +=
              'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error';
          } else if (isActive) {
            tabClasses +=
              'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary';
          } else if (useErrorAccent) {
            tabClasses +=
              'text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/40';
          } else {
            tabClasses +=
              'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
          }

          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(tab.id)}
              className={tabClasses}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span className="font-label text-label-sm uppercase">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
