import type {
  CampProtocolItem,
  ChecklistItem,
  MissionProfileId,
  PaquetageContextTab,
  TelemetryTone,
} from '../types/cockpit';

interface ChecklistPaquetageViewProps {
  contextTab: PaquetageContextTab;
  onSelectContextTab: (tab: PaquetageContextTab) => void;
  missionProfile: MissionProfileId;
  onSelectMissionProfile: (profile: MissionProfileId) => void;
  checklistItems: ChecklistItem[];
  onToggleChecklistItem: (id: string) => void;
  campProtocols: CampProtocolItem[];
  onToggleCampProtocol: (id: string) => void;
}

const BADGE_CLASSES: Record<TelemetryTone, string> = {
  success:
    'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border border-light-success dark:border-dark-success',
  warning:
    'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container border border-light-warning dark:border-dark-warning',
  error:
    'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error',
  primary:
    'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary',
};

const ICON_TONE_CLASSES: Record<TelemetryTone, string> = {
  success: 'text-light-success dark:text-dark-success',
  warning: 'text-light-warning dark:text-dark-warning',
  error: 'text-light-error dark:text-dark-error',
  primary: 'text-light-primary dark:text-dark-primary',
};

export function ChecklistPaquetageView({
  contextTab,
  onSelectContextTab,
  missionProfile,
  onSelectMissionProfile,
  checklistItems,
  onToggleChecklistItem,
  campProtocols,
  onToggleCampProtocol,
}: ChecklistPaquetageViewProps) {
  const isShort = missionProfile === 'short';

  const checkedCount = checklistItems.filter((item) =>
    isShort ? item.checkedShort : item.checkedRaid
  ).length;
  const totalCount = checklistItems.length;
  const anomalyCount = totalCount - checkedCount;
  const readinessPct = Math.round((checkedCount / totalCount) * 100);
  const allReady = anomalyCount === 0;

  const gaugeTone: TelemetryTone = allReady ? 'success' : anomalyCount >= 2 ? 'warning' : 'warning';
  const gaugeBorderClass = allReady
    ? 'border-light-success dark:border-dark-success'
    : 'border-light-warning dark:border-dark-warning';
  const gaugeTextClass = ICON_TONE_CLASSES[gaugeTone];
  const gaugeBarClass = allReady
    ? 'bg-light-success dark:bg-dark-success'
    : 'bg-light-warning dark:bg-dark-warning';

  const anomalyText = allReady
    ? `${readinessPct}% PRÊT — CONFORMITÉ TOTALE`
    : `${readinessPct}% PRÊT — ${anomalyCount} ${
        anomalyCount > 1 ? 'ANOMALIES CRITIQUES' : 'ANOMALIE CRITIQUE'
      }`;

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-page-margin py-gutter-lg pb-28 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
        {/* Context Selector (Segmented Control) */}
        <div className="flex flex-col gap-gutter-lg">
          <div
            role="tablist"
            aria-label="Contexte mission"
            className="grid grid-cols-2 gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md"
          >
            <button
              role="tab"
              type="button"
              id="tab-paquetage"
              aria-selected={contextTab === 'paquetage'}
              aria-controls="panel-paquetage"
              onClick={() => onSelectContextTab('paquetage')}
              className={`min-h-12 px-3 py-2 rounded-sm flex items-center justify-center transition-colors duration-state-change cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                contextTab === 'paquetage'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="font-label text-label-sm uppercase">PRÉPARATION SORTIE</span>
            </button>
            <button
              role="tab"
              type="button"
              id="tab-protocoles"
              aria-selected={contextTab === 'protocoles'}
              aria-controls="panel-protocoles"
              onClick={() => onSelectContextTab('protocoles')}
              className={`min-h-12 px-3 py-2 rounded-sm flex items-center justify-center transition-colors duration-state-change cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                contextTab === 'protocoles'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="font-label text-label-sm uppercase">PROTOCOLES CAMP</span>
            </button>
          </div>

          {/* VIEW 1: Préparation de Sortie (Paquetage) */}
          {contextTab === 'paquetage' && (
            <section
              role="tabpanel"
              id="panel-paquetage"
              aria-labelledby="tab-paquetage"
              className="flex flex-col gap-gutter-lg"
            >
              {/* Mission Profile Choice */}
              <div className="flex flex-col gap-gutter-sm">
                <h1 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  PROFIL DE MISSION
                </h1>
                <div className="grid grid-cols-2 gap-gutter-md">
                  <button
                    type="button"
                    aria-pressed={isShort}
                    onClick={() => onSelectMissionProfile('short')}
                    className={`min-h-12 p-gutter-md rounded-md text-left flex flex-col gap-1 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                      isShort
                        ? 'bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    <span
                      className={`font-title text-title-sm ${
                        isShort
                          ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      Sortie courte (4h)
                    </span>
                    <span
                      className={`font-body text-body-sm ${
                        isShort
                          ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      À pied • Léger
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={!isShort}
                    onClick={() => onSelectMissionProfile('raid')}
                    className={`min-h-12 p-gutter-md rounded-md text-left flex flex-col gap-1 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                      !isShort
                        ? 'bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    <span
                      className={`font-title text-title-sm ${
                        !isShort
                          ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      Raid QrX16 (4j)
                    </span>
                    <span
                      className={`font-body text-body-sm ${
                        !isShort
                          ? 'text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      Autonomie totale
                    </span>
                  </button>
                </div>
              </div>

              {/* Global Conformity Gauge */}
              <article
                className={`bg-light-surface-container dark:bg-dark-surface-container border ${gaugeBorderClass} rounded-md p-gutter-lg flex flex-col gap-gutter-sm`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-label text-label-lg uppercase ${gaugeTextClass}`}>
                    {anomalyText}
                  </span>
                  <span className={`font-mono text-mono-md tabular-nums ${gaugeTextClass}`}>
                    {checkedCount}/{totalCount}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full ${gaugeBarClass} rounded-full transition-all duration-200`}
                    style={{ width: `${readinessPct}%` }}
                  />
                </div>
              </article>

              {/* Dual-Validation Equipment List */}
              <div className="flex flex-col gap-gutter-md">
                <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  PAQUETAGE &amp; DOUBLE VALIDATION
                </h2>

                {checklistItems.map((item) => {
                  const checked = isShort ? item.checkedShort : item.checkedRaid;
                  const status = checked
                    ? { label: 'Opérationnel', tone: 'success' as TelemetryTone }
                    : isShort
                    ? item.statusShort
                    : item.statusRaid;
                  const subtitle = isShort ? item.subtitleShort : item.subtitleRaid;

                  const cardBorderClass = checked
                    ? 'border-light-outline dark:border-dark-outline'
                    : status.tone === 'error'
                    ? 'border-light-error dark:border-dark-error'
                    : 'border-light-warning dark:border-dark-warning';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => onToggleChecklistItem(item.id)}
                      className={`min-h-12 w-full text-left bg-light-surface-container dark:bg-dark-surface-container border ${cardBorderClass} rounded-md p-gutter-md flex items-center justify-between gap-gutter-md cursor-pointer transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary`}
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`w-12 h-12 rounded flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-light-success-container dark:bg-dark-success-container border border-light-success dark:border-dark-success'
                              : 'bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline dark:border-dark-outline'
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[24px] ${
                              checked
                                ? 'text-light-success dark:text-dark-success'
                                : status.tone === 'error'
                                ? 'text-light-primary dark:text-dark-primary'
                                : ICON_TONE_CLASSES[status.tone]
                            }`}
                            aria-hidden="true"
                          >
                            {checked ? 'check' : item.icon}
                          </span>
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {item.title}
                          </span>
                          <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {checked && !isShort && item.id === 'water'
                              ? '8L / 8L requis'
                              : checked && !isShort && item.id === 'gps'
                              ? 'Batterie 100% (Appoint)'
                              : subtitle}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-sm font-label text-label-sm uppercase shrink-0 whitespace-nowrap ${
                          BADGE_CLASSES[status.tone]
                        }`}
                      >
                        {status.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* VIEW 2: Protocoles & Maintenance Camp */}
          {contextTab === 'protocoles' && (
            <section
              role="tabpanel"
              id="panel-protocoles"
              aria-labelledby="tab-protocoles"
              className="flex flex-col gap-gutter-md"
            >
              <h1 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                MAINTENANCE CAMP QUOTIDIENNE
              </h1>

              {campProtocols.map((protocol) => {
                const status = protocol.checked ? protocol.doneStatus : protocol.pendingStatus;
                const borderClass = protocol.checked
                  ? 'border-light-outline dark:border-dark-outline'
                  : protocol.pendingStatus.tone === 'warning'
                  ? 'border-light-warning dark:border-dark-warning'
                  : 'border-light-outline dark:border-dark-outline';

                return (
                  <button
                    key={protocol.id}
                    type="button"
                    aria-pressed={protocol.checked}
                    onClick={() => onToggleCampProtocol(protocol.id)}
                    className={`min-h-12 w-full text-left bg-light-surface-container dark:bg-dark-surface-container border ${borderClass} rounded-md p-gutter-md flex items-center justify-between gap-gutter-md cursor-pointer transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary`}
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span
                        className={`w-12 h-12 rounded flex items-center justify-center shrink-0 ${
                          protocol.checked
                            ? 'bg-light-success-container dark:bg-dark-success-container border border-light-success dark:border-dark-success'
                            : 'bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline dark:border-dark-outline'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[24px] ${
                            protocol.checked
                              ? 'text-light-success dark:text-dark-success'
                              : ICON_TONE_CLASSES[protocol.pendingStatus.tone]
                          }`}
                          aria-hidden="true"
                        >
                          {protocol.checked ? 'check' : protocol.icon}
                        </span>
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                          {protocol.title}
                        </span>
                        <span
                          className={`font-mono text-mono-sm tabular-nums ${
                            !protocol.checked && protocol.pendingStatus.tone === 'warning'
                              ? 'text-light-warning dark:text-dark-warning'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {protocol.checked ? protocol.subtitleDone : protocol.subtitle}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-sm font-label text-label-sm uppercase shrink-0 whitespace-nowrap ${
                        BADGE_CLASSES[status.tone]
                      }`}
                    >
                      {status.label}
                    </span>
                  </button>
                );
              })}
            </section>
          )}
        </div>
      </div>

      {/* Desktop Lateral Summary */}
      <aside
        data-secondary-telemetry
        className="lg:col-span-4 flex flex-col gap-gutter-lg"
        aria-label="Synthèse charge QrX16"
      >
        <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              CAPACITÉ MULE QrX16
            </span>
            <span className="font-mono text-mono-md tabular-nums text-light-primary dark:text-dark-primary">
              {isShort ? '0 / 90 kg' : '68 / 90 kg'}
            </span>
          </header>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isShort
              ? 'Sortie légère à pied — Mule QrX16 stationnée au camp de base.'
              : 'Marge disponible pour +2L eau et batterie de secours GPS avant départ.'}
          </p>
        </article>
      </aside>
    </main>
  );
}
