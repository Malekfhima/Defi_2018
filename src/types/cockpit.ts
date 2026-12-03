export type DisplayMode = 'dark' | 'light' | 'low-load';

export type CockpitAlertState = 'nominal' | 'critical';

export type NavTab = 'survie' | 'paquetage' | 'star-cmd';

export type MissionProfileId = 'short' | 'raid';

export type PaquetageContextTab = 'paquetage' | 'protocoles';

export type TelemetryTone = 'success' | 'warning' | 'error' | 'primary';

export interface TelemetryMetric {
  id: 'sol' | 'air' | 'hygro' | 'vent';
  label: string;
  icon: string;
  statusLabel: string;
  value: string;
  delta: string;
  tone: TelemetryTone;
  deltaTone: TelemetryTone;
  borderTone?: 'default' | 'warning' | 'error';
}

export interface ChecklistItem {
  id: string;
  title: string;
  subtitleShort: string;
  subtitleRaid: string;
  icon: string;
  checkedShort: boolean;
  checkedRaid: boolean;
  statusShort: { label: string; tone: TelemetryTone };
  statusRaid: { label: string; tone: TelemetryTone };
  weightKg: number;
}

export interface CampProtocolItem {
  id: string;
  title: string;
  subtitle: string;
  subtitleDone: string;
  icon: string;
  checked: boolean;
  pendingStatus: { label: string; tone: TelemetryTone };
  doneStatus: { label: string; tone: TelemetryTone };
}

export interface BiometricGauge {
  id: string;
  label: string;
  value: string;
  unit: string;
  strokeColor: string;
  dashOffset: number;
  valueTone: TelemetryTone;
  unitTone: 'muted' | TelemetryTone;
}
