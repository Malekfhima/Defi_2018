import type { IconName } from '../components/Icon';
import type { TelemetryTone } from '../theme';

export interface TelemetryMetric {
  id: 'sol' | 'air' | 'hygro' | 'vent';
  label: string;
  icon: IconName;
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
  icon: IconName;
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
  icon: IconName;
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
  /** Fraction du cercle restant à parcourir, entre 0 et 1. */
  progress: number;
  valueTone: TelemetryTone;
  unitTone: 'muted' | TelemetryTone;
}
