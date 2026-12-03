import { useEffect, useState } from 'react';
import { BIOMETRIC_GAUGES } from '../data/cockpitData';
import type { CockpitAlertState, TelemetryTone } from '../types/cockpit';

interface StarCommandViewProps {
  alertState: CockpitAlertState;
  sosSent: boolean;
  onTriggerSos: () => void;
  onResetSos: () => void;
}

const VALUE_TONE_CLASSES: Record<TelemetryTone, string> = {
  success: 'text-light-success dark:text-dark-success',
  warning: 'text-light-warning dark:text-dark-warning',
  error: 'text-light-error dark:text-dark-error',
  primary: 'text-light-primary dark:text-dark-primary',
};

export function StarCommandView({
  alertState,
  sosSent,
  onTriggerSos,
  onResetSos,
}: StarCommandViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [syncConfirmed, setSyncConfirmed] = useState(false);

  const isCritical = alertState === 'critical';

  // Adjust heart rate & hydration slightly when critical alert is active
  const gauges = BIOMETRIC_GAUGES.map((g) => {
    if (!isCritical) return g;
    if (g.id === 'hr') return { ...g, value: '128', dashOffset: 28, valueTone: 'error' as TelemetryTone, strokeColor: '#EF4444' };
    if (g.id === 'hyd') return { ...g, value: '64%', dashOffset: 58 };
    return g;
  });

  useEffect(() => {
    if (!modalOpen) return;

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onTriggerSos();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, onTriggerSos]);

  const openVigilanceModal = () => {
    setCountdown(30);
    setModalOpen(true);
  };

  const confirmConsciousness = () => {
    setModalOpen(false);
    setCountdown(30);
    onResetSos();
  };

  const handleForceSync = () => {
    setSyncConfirmed(true);
    window.setTimeout(() => {
      setSyncConfirmed(false);
    }, 2500);
  };

  const hrValue = isCritical ? 128 : 114;
  const hydValue = isCritical ? 64 : 76;
  const telemetryJson = JSON.stringify({
    id: 'NAMIB-1',
    hr: hrValue,
    vig: 88,
    hyd: hydValue,
    gps: '-24.636,15.312',
    tx: sosSent ? 'SOS' : 'OK',
  });

  return (
    <>
      <main className="flex-1 w-full max-w-6xl mx-auto px-page-margin py-gutter-lg pb-28 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Automatic Biometric Monitoring (Zero Intervention) */}
          <section aria-label="Monitoring biométrique automatique" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h1 className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                BIOMÉTRIE AUTOMATIQUE
              </h1>
              <span className="font-label text-label-sm uppercase text-light-success dark:text-dark-success">
                ZÉRO SAISIE
              </span>
            </div>

            <div className="grid grid-cols-2 gap-gutter-md">
              {gauges.map((gauge) => (
                <article
                  key={gauge.id}
                  className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-md flex items-center gap-gutter-md"
                >
                  <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke="currentColor"
                      className="text-light-outline dark:text-dark-outline"
                      strokeWidth="6"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke={gauge.strokeColor}
                      strokeWidth="6"
                      strokeDasharray="163"
                      strokeDashoffset={gauge.dashOffset}
                      strokeLinecap="round"
                      transform="rotate(-90 32 32)"
                    />
                  </svg>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {gauge.label}
                    </span>
                    <span className={`font-mono text-mono-lg tabular-nums ${VALUE_TONE_CLASSES[gauge.valueTone]}`}>
                      {gauge.value}
                    </span>
                    <span
                      className={`font-mono text-mono-sm ${
                        gauge.unitTone === 'muted'
                          ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : VALUE_TONE_CLASSES[gauge.unitTone]
                      }`}
                    >
                      {gauge.unit}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Vigilance Verification Module (Anti-Malaise) */}
          <section aria-label="Vérification de vigilance anti-malaise">
            <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      sosSent
                        ? 'text-light-error dark:text-dark-error'
                        : 'text-light-success dark:text-dark-success'
                    }`}
                    aria-hidden="true"
                  >
                    health_and_safety
                  </span>
                  <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Capteur Anti-Malaise
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-sm font-label text-label-sm uppercase ${
                    sosSent
                      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error'
                      : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border border-light-success dark:border-dark-success'
                  }`}
                >
                  {sosSent ? 'SOS ACTIF' : 'ACTIF'}
                </span>
              </header>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Déclenche une alerte SOS automatique vers Star Command après 30s sans réponse en cas de chute ou d&apos;immobilité prolongée.
              </p>

              <footer>
                <button
                  type="button"
                  onClick={openVigilanceModal}
                  className="min-h-12 w-full px-4 py-3 rounded bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning text-light-on-warning-container dark:text-dark-on-warning-container font-label uppercase inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-warning dark:focus-visible:outline-dark-warning"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    notifications_active
                  </span>
                  <span className="font-label text-label-sm uppercase">
                    SIMULER UNE BAISSE DE VIGILANCE
                  </span>
                </button>
              </footer>
            </article>
          </section>
        </div>

        {/* Right / Star Command Satellite Stream */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg" aria-label="Flux télémétrique Star Command">
          <article
            className={`bg-light-surface-container dark:bg-dark-surface-container border rounded-md p-gutter-lg flex flex-col gap-gutter-md ${
              sosSent
                ? 'border-light-error dark:border-dark-error'
                : 'border-light-primary dark:border-dark-primary'
            }`}
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    sosSent
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-primary dark:text-dark-primary'
                  }`}
                  aria-hidden="true"
                >
                  satellite_alt
                </span>
                <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  STAR COMMAND (QG)
                </h2>
              </div>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  sosSent
                    ? 'bg-light-error dark:bg-dark-error'
                    : 'bg-light-success dark:bg-dark-success'
                }`}
                aria-hidden="true"
              />
            </header>

            <div
              className={`px-3 py-2 rounded-sm border ${
                sosSent
                  ? 'bg-light-error-container dark:bg-dark-error-container border-light-error dark:border-dark-error'
                  : 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary'
              }`}
            >
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  sosSent
                    ? 'text-light-on-error-container dark:text-dark-on-error-container'
                    : 'text-light-on-primary-container dark:text-dark-on-primary-container'
                }`}
              >
                {sosSent
                  ? 'SOS TRANSMIS VERS QG • LATENCE 1.1s'
                  : 'LIAISON SATELLITE ACTIVE • LATENCE 1.1s'}
              </span>
            </div>

            <div
              data-secondary-telemetry
              className="p-3 rounded-sm bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline overflow-x-auto"
            >
              <pre className="font-mono text-mono-sm text-light-primary dark:text-dark-primary leading-relaxed">
                {telemetryJson}
              </pre>
            </div>

            <footer>
              <button
                type="button"
                onClick={handleForceSync}
                className={`min-h-12 w-full px-4 py-3 rounded font-label uppercase inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                  syncConfirmed
                    ? 'bg-light-success dark:bg-dark-success text-light-on-success dark:text-dark-on-success'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {syncConfirmed ? 'check_circle' : 'sync'}
                </span>
                <span className="font-label text-label-lg uppercase">
                  {syncConfirmed ? 'SYNCHRONISATION QG OK • 1.1s' : 'FORCER SYNCHRONISATION QG'}
                </span>
              </button>
            </footer>
          </article>
        </aside>
      </main>

      {/* Full-Screen Vigilance Alert Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-background/95 dark:bg-dark-background/95"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="vigilance-modal-title"
          aria-describedby="vigilance-modal-desc"
        >
          <div className="bg-light-surface-container dark:bg-dark-surface-container border-2 border-light-error dark:border-dark-error rounded-lg p-6 max-w-sm w-full text-light-on-surface dark:text-dark-on-surface shadow-2xl">
            <header className="flex flex-col items-center text-center gap-2 mb-4">
              <span
                className="material-symbols-outlined text-[44px] text-light-error dark:text-dark-error"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                warning
              </span>
              <h2
                id="vigilance-modal-title"
                className="font-headline text-headline-md uppercase text-light-error dark:text-dark-error"
              >
                VÉRIFICATION DE VIGILANCE
              </h2>
            </header>

            <div id="vigilance-modal-desc" className="flex flex-col items-center text-center gap-3 mb-6">
              <p className="font-mono text-mono-xl tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {countdown > 0 ? `${countdown}s` : 'SOS ENVOYÉ'}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Envoi automatique d&apos;un SOS satellite vers Star Command à la fin du compte à rebours.
              </p>
            </div>

            <footer className="flex flex-col gap-3">
              <button
                type="button"
                autoFocus
                onClick={confirmConsciousness}
                className="min-h-14 w-full px-5 py-4 rounded bg-light-success dark:bg-dark-success text-light-on-success dark:text-dark-on-success font-label uppercase flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-success dark:focus-visible:outline-dark-success"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-label-lg uppercase">
                  CONFIRMER CONSCIENCE (JE VAIS BIEN)
                </span>
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
