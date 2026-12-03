import { CRITICAL_TELEMETRY, NOMINAL_TELEMETRY } from '../data/cockpitData';
import type { CockpitAlertState, TelemetryMetric, TelemetryTone } from '../types/cockpit';

interface CockpitSurvieViewProps {
  alertState: CockpitAlertState;
  onToggleAlertState: (next: CockpitAlertState) => void;
  muleRecalled: boolean;
  onToggleMuleRecall: () => void;
  thermalShelterActive: boolean;
  onToggleThermalShelter: () => void;
}

const TONE_TEXT_CLASSES: Record<TelemetryTone, string> = {
  success: 'text-light-success dark:text-dark-success',
  warning: 'text-light-warning dark:text-dark-warning',
  error: 'text-light-error dark:text-dark-error',
  primary: 'text-light-primary dark:text-dark-primary',
};

const CARD_BORDER_CLASSES: Record<NonNullable<TelemetryMetric['borderTone']>, string> = {
  default: 'border-light-outline dark:border-dark-outline',
  warning: 'border-light-warning dark:border-dark-warning',
  error: 'border-light-error dark:border-dark-error',
};

export function CockpitSurvieView({
  alertState,
  onToggleAlertState,
  muleRecalled,
  onToggleMuleRecall,
  thermalShelterActive,
  onToggleThermalShelter,
}: CockpitSurvieViewProps) {
  const isCritical = alertState === 'critical';
  const metrics = isCritical ? CRITICAL_TELEMETRY : NOMINAL_TELEMETRY;

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-page-margin py-gutter-lg pb-28 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Left / Primary Column */}
      <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
        {!isCritical ? (
          /* Priority Decision Banner (Nominal) */
          <section aria-label="Statut décisionnel prioritaire">
            <article className="bg-light-success-container dark:bg-dark-success-container border border-light-success dark:border-dark-success rounded-md p-gutter-lg flex items-start gap-gutter-md">
              <span
                className="material-symbols-outlined text-[28px] text-light-success dark:text-dark-success shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                verified_user
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-light-on-success-container dark:text-dark-on-success-container">
                  DÉCISION OPÉRATIONNELLE • NOMINAL
                </span>
                <h1 className="font-headline text-headline-md uppercase text-light-on-success-container dark:text-dark-on-success-container">
                  CONDITIONS DE RAID FAVORABLES
                </h1>
                <p className="font-body text-body-sm text-light-on-success-container dark:text-dark-on-success-container">
                  Fenêtre thermique ouverte jusqu&apos;à 16h00 • Secteur Nord dégagé
                </p>
              </div>
            </article>
          </section>
        ) : (
          /* Critical Alert Banners (Vital Pulse + Sentinel Hazard) */
          <section aria-label="Alerte vitale critique" className="flex flex-col gap-gutter-md">
            <article
              className={`${
                thermalShelterActive ? '' : 'vital-halo '
              }bg-light-error-container dark:bg-dark-error-container border-2 border-light-error dark:border-dark-error rounded-md p-gutter-lg flex flex-col gap-gutter-md`}
            >
              <div className="flex items-start gap-gutter-md">
                <span
                  className="material-symbols-outlined text-[32px] text-light-error dark:text-dark-error shrink-0"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  warning
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm uppercase text-light-on-error-container dark:text-dark-error">
                    ALERTE VITALE • COUP DE CHALEUR
                  </span>
                  <h1 className="font-headline text-headline-md uppercase text-light-on-error-container dark:text-dark-on-error-container">
                    SOL +70°C / AIR +47°C — REPORTER LE DÉPART
                  </h1>
                  {thermalShelterActive && (
                    <p className="font-body text-body-sm text-light-on-error-container dark:text-dark-on-error-container">
                      Abri thermique déployé • Hydratation prioritaire toutes les 15 min
                    </p>
                  )}
                </div>
              </div>
              <footer>
                <button
                  type="button"
                  onClick={onToggleThermalShelter}
                  className={`min-h-12 w-full px-4 py-3 rounded font-label uppercase inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error dark:focus-visible:outline-dark-error ${
                    thermalShelterActive
                      ? 'bg-light-success dark:bg-dark-success text-light-on-success dark:text-dark-on-success'
                      : 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {thermalShelterActive ? 'check_circle' : 'shield'}
                  </span>
                  <span className="font-label text-label-lg uppercase">
                    {thermalShelterActive
                      ? 'PROTOCOLE ABRI THERMIQUE ACTIF'
                      : 'ACTIVER PROTOCOLE ABRI THERMIQUE'}
                  </span>
                </button>
              </footer>
            </article>

            {/* Sentinel Hazard Alert */}
            <article className="bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning rounded-md p-gutter-md flex items-start gap-gutter-md">
              <span
                className="material-symbols-outlined text-[26px] text-light-warning dark:text-dark-warning shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                radar
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-light-on-warning-container dark:text-dark-warning">
                  SENTINELLE CH2019 • MENACE FAUNE
                </span>
                <p className="font-title text-title-sm text-light-on-warning-container dark:text-dark-on-warning-container">
                  Serpent détecté à 12m Nord — RESTER EN ZONE SÛRE
                </p>
              </div>
            </article>
          </section>
        )}

        {/* Environmental Telemetry 2x2 Grid */}
        <section
          data-secondary-telemetry
          aria-label={isCritical ? 'Télémétrie environnementale critique' : 'Télémétrie environnementale'}
          className="flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              TÉLÉMÉTRIE ENVIRONNEMENTALE
            </h2>
            <span
              className={`font-mono text-mono-sm tabular-nums ${
                isCritical
                  ? 'text-light-error dark:text-dark-error'
                  : 'text-light-primary dark:text-dark-primary'
              }`}
            >
              {isCritical ? 'SEUIL DÉPASSÉ' : 'MAJ 00:04'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            {metrics.map((metric) => {
              const borderClass = CARD_BORDER_CLASSES[metric.borderTone ?? 'default'];
              const statusToneClass = TONE_TEXT_CLASSES[metric.tone];
              const deltaToneClass = TONE_TEXT_CLASSES[metric.deltaTone];
              const valueToneClass = isCritical
                ? TONE_TEXT_CLASSES[metric.tone]
                : 'text-light-on-surface dark:text-dark-on-surface';

              const iconToneClass =
                metric.id === 'vent' && !isCritical
                  ? TONE_TEXT_CLASSES.primary
                  : TONE_TEXT_CLASSES[metric.tone];

              return (
                <article
                  key={metric.id}
                  className={`bg-light-surface-container dark:bg-dark-surface-container border ${borderClass} rounded-md p-gutter-md flex flex-col gap-gutter-sm`}
                >
                  <header className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`material-symbols-outlined text-[18px] ${iconToneClass}`}
                        aria-hidden="true"
                      >
                        {metric.icon}
                      </span>
                      <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {metric.label}
                      </span>
                    </div>
                    <span className={`font-label text-label-sm uppercase ${statusToneClass}`}>
                      {metric.statusLabel}
                    </span>
                  </header>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className={`font-mono text-mono-lg tabular-nums ${valueToneClass}`}>
                      {metric.value}
                    </span>
                    <span className={`font-mono text-mono-sm tabular-nums ${deltaToneClass}`}>
                      {metric.delta}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Navigation & GPS Radar Module */}
        <section
          data-secondary-telemetry={isCritical ? '' : undefined}
          aria-label="Navigation et radar GPS"
        >
          <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                >
                  explore
                </span>
                <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  RADAR GPS
                </h2>
              </div>
              <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
                24°38&apos;12&quot;S • 15°18&apos;44&quot;E
              </span>
            </header>

            <div className="flex items-center gap-gutter-lg">
              {/* Vector Compass SVG */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-24 h-24" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    className="text-light-outline dark:text-dark-outline"
                    strokeWidth="2"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="28"
                    fill="none"
                    stroke="currentColor"
                    className="text-light-outline dark:text-dark-outline"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  {!isCritical ? (
                    <>
                      <text x="50" y="16" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="Space Grotesk" fontWeight="700">
                        N
                      </text>
                      <text x="86" y="54" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="Space Grotesk" fontWeight="700">
                        E
                      </text>
                      <text x="50" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="Space Grotesk" fontWeight="700">
                        S
                      </text>
                      <text x="14" y="54" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="Space Grotesk" fontWeight="700">
                        O
                      </text>
                      <g transform="rotate(42 50 50)">
                        <polygon points="50,18 57,54 50,48 43,54" fill="#06B6D4" />
                      </g>
                    </>
                  ) : (
                    <>
                      <circle cx="50" cy="24" r="5" fill="#EF4444" />
                      <circle cx="50" cy="24" r="9" fill="none" stroke="#EF4444" strokeWidth="1.5" />
                      <g transform="rotate(42 50 50)">
                        <polygon points="50,22 56,54 50,48 44,54" fill="#06B6D4" />
                      </g>
                    </>
                  )}
                </svg>
              </div>

              <div className="flex-1 flex flex-col gap-gutter-sm">
                {!isCritical ? (
                  <div className="flex items-baseline justify-between border-b border-light-outline dark:border-dark-outline pb-2">
                    <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      CAP ACTUEL
                    </span>
                    <span className="font-mono text-mono-lg tabular-nums text-light-primary dark:text-dark-primary">
                      042° NE
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between border-b border-light-outline dark:border-dark-outline pb-2">
                    <span className="font-label text-label-sm uppercase text-light-error dark:text-dark-error">
                      MENACE NORD
                    </span>
                    <span className="font-mono text-mono-md tabular-nums text-light-error dark:text-dark-error">
                      12 m N
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Camp de Base
                  </span>
                  <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    1.4 km
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hélisurface évac.
                  </span>
                  <span className="font-mono text-mono-md tabular-nums text-light-warning dark:text-dark-warning">
                    3.8 km
                  </span>
                </div>
              </div>
            </div>
          </article>
        </section>
      </div>

      {/* Right / Lateral Telemetry & Robot Interoperability Column */}
      <aside className="lg:col-span-4 flex flex-col gap-gutter-lg" aria-label="Interopérabilité robots">
        <div className="flex items-center justify-between">
          <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isCritical ? 'ACTIONS ROBOTS' : 'INTEROPÉRABILITÉ ROBOTS'}
          </h2>
          <button
            type="button"
            onClick={() => onToggleAlertState(isCritical ? 'nominal' : 'critical')}
            className="text-light-primary dark:text-dark-primary font-label text-label-sm uppercase underline cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
          >
            {isCritical ? 'ÉTAT NOMINAL' : 'VOIR ÉTAT ALERTE'}
          </button>
        </div>

        {/* QrX16 Mule 4x4 Card */}
        <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                smart_toy
              </span>
              <div>
                <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  QrX16 • Mule 4x4
                </h3>
                <p
                  className={`font-body text-body-sm ${
                    muleRecalled
                      ? 'text-light-error dark:text-dark-error'
                      : isCritical
                      ? 'text-light-warning dark:text-dark-warning'
                      : 'text-light-success dark:text-dark-success'
                  }`}
                >
                  {muleRecalled
                    ? 'Transit auto • Hélisurface'
                    : isCritical
                    ? "En attente d'ordre"
                    : 'Asservissement actif'}
                </p>
              </div>
            </div>
            <span className="font-mono text-mono-md tabular-nums text-light-success dark:text-dark-success">
              84%
            </span>
          </header>

          {!isCritical && (
            <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div className="h-full bg-light-success dark:bg-dark-success rounded-full" style={{ width: '84%' }} />
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Charge utile
            </span>
            <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
              68 kg
            </span>
          </div>

          <footer>
            <button
              type="button"
              onClick={onToggleMuleRecall}
              className={`min-h-12 w-full px-4 py-3 rounded font-label uppercase inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error dark:focus-visible:outline-dark-error ${
                isCritical || muleRecalled
                  ? 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                  : 'bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error text-light-on-error-container dark:text-dark-on-error-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                emergency_home
              </span>
              <span className="font-label text-label-sm uppercase">
                {muleRecalled
                  ? 'RAPPEL EN COURS • HÉLISURFACE'
                  : 'RAPPEL AUTOMATIQUE VERS HÉLISURFACE'}
              </span>
            </button>
          </footer>
        </article>

        {/* CH2019 Sentinel Robot Card (Nominal state) */}
        {!isCritical && (
          <article
            data-secondary-telemetry
            className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                >
                  radar
                </span>
                <div>
                  <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    CH2019 • Sentinelle
                  </h3>
                  <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                    Périmètre actif • 25m
                  </p>
                </div>
              </div>
              <span className="font-mono text-mono-md tabular-nums text-light-warning dark:text-dark-warning">
                62%
              </span>
            </header>

            <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div className="h-full bg-light-warning dark:bg-dark-warning rounded-full" style={{ width: '62%' }} />
            </div>

            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Dernier scan radar
              </span>
              <span className="font-mono text-mono-sm tabular-nums text-light-success dark:text-dark-success">
                00:12 • RAS
              </span>
            </div>
          </article>
        )}
      </aside>
    </main>
  );
}
