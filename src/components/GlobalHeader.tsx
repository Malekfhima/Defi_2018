import type { CockpitAlertState, DisplayMode } from '../types/cockpit';

interface GlobalHeaderProps {
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  alertState: CockpitAlertState;
  latencySec: string;
}

export function GlobalHeader({
  displayMode,
  onChangeDisplayMode,
  alertState,
  latencySec,
}: GlobalHeaderProps) {
  const isCritical = alertState === 'critical';
  const currentTime = isCritical ? '15:08' : '14:22';
  const batteryLevel = isCritical ? '78%' : '89%';
  const batteryIcon = isCritical ? 'battery_4_bar' : 'battery_5_bar';

  const modes: { id: DisplayMode; label: string; icon: string }[] = [
    { id: 'dark', label: 'SOMBRE', icon: 'dark_mode' },
    { id: 'light', label: 'LIGHT', icon: 'wb_sunny' },
    { id: 'low-load', label: 'ÉPURÉ', icon: 'visibility_off' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline dark:border-dark-outline px-gutter-lg py-gutter-sm">
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isCritical
                  ? 'bg-light-error dark:bg-dark-error'
                  : 'bg-light-success dark:bg-dark-success'
              }`}
              aria-hidden="true"
            />
            <span className="font-label text-label-lg uppercase text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
              NAMIB-1
            </span>
            <span className="font-mono text-mono-sm tabular-nums text-light-on-primary-container dark:text-dark-on-primary-container px-2 py-0.5 rounded-sm bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary whitespace-nowrap shrink-0">
              SAT • {latencySec}
            </span>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {currentTime}
            </span>
            <div
              className={`flex items-center gap-1 ${
                isCritical
                  ? 'text-light-warning dark:text-dark-warning'
                  : 'text-light-success dark:text-dark-success'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {batteryIcon}
              </span>
              <span className="font-mono text-mono-sm tabular-nums">{batteryLevel}</span>
            </div>
          </div>
        </div>

        {/* Mode Switcher: Sombre / Light / Épuré */}
        <div className="grid grid-cols-3 gap-gutter-sm" role="group" aria-label="Modes d'affichage cockpit">
          {modes.map((mode) => {
            const active = displayMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeDisplayMode(mode.id)}
                className={
                  active
                    ? 'min-h-12 px-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label flex items-center justify-center gap-1.5 transition-colors duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary'
                    : 'min-h-12 px-2 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label flex items-center justify-center gap-1.5 transition-colors duration-state-change whitespace-nowrap cursor-pointer hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary'
                }
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {mode.icon}
                </span>
                <span className="font-label text-label-sm uppercase">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
