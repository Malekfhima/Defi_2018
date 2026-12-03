import type { IconName } from '../components/Icon';
import type {
  BiometricGauge,
  CampProtocolItem,
  ChecklistItem,
  TelemetryMetric,
} from '../types/cockpit';
import type { TelemetryTone } from '../theme';
import type {
  CampTaskApi,
  ChecklistMode,
  MissionChecklist,
  StarCommandFrame,
  Telemetry,
} from '../api/solvia';

const TONE_STROKE: Record<TelemetryTone, string> = {
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  primary: '#06B6D4',
};

const CHECKLIST_ICONS: Record<string, IconName> = {
  water: 'water',
  radio: 'antenna',
  gps: 'crosshairs-gps',
  medkit: 'medical-bag',
  solar_charger: 'solar-power',
  beacon: 'alarm-light',
};

const CAMP_ICONS: Record<string, IconName> = {
  'medical-check': 'water-plus',
  'solar-cleaning': 'solar-power',
  'wind-check': 'wind-turbine',
};

function severityTone(value: number, warning: number, critical: number): TelemetryTone {
  if (value >= critical) return 'error';
  if (value >= warning) return 'warning';
  return 'success';
}

function deltaLabel(current: number, previous: number | undefined, unit: string): string {
  if (previous === undefined || !Number.isFinite(previous)) return 'STABLE';
  const diff = Math.round(current - previous);
  if (diff === 0) return 'STABLE';
  return `${diff > 0 ? '+' : ''}${diff}${unit}`;
}

export function buildTelemetryMetrics(
  telemetry: Telemetry | null,
  previous?: Telemetry | null
): TelemetryMetric[] {
  if (!telemetry) return [];

  const { environment } = telemetry;
  const previousEnvironment = previous?.environment;

  const solTone = severityTone(environment.soilTempC, 55, 65);
  const airTone = severityTone(environment.airTempC, 40, 45);
  const hygroTone: TelemetryTone =
    environment.humidityPct <= 8 ? 'error' : environment.humidityPct <= 15 ? 'warning' : 'success';
  const windTone = severityTone(environment.windKmh, 25, 35);

  return [
    {
      id: 'sol',
      label: 'SOL',
      icon: 'terrain',
      statusLabel: solTone === 'error' ? 'CRITIQUE' : solTone === 'warning' ? 'ATTENTION' : 'NOMINAL',
      value: `${Math.round(environment.soilTempC)}°C`,
      delta: deltaLabel(environment.soilTempC, previousEnvironment?.soilTempC, '°C'),
      tone: solTone,
      deltaTone: solTone,
      borderTone: solTone === 'error' ? 'error' : solTone === 'warning' ? 'warning' : 'default',
    },
    {
      id: 'air',
      label: 'AIR',
      icon: 'thermometer',
      statusLabel: airTone === 'error' ? 'CRITIQUE' : airTone === 'warning' ? 'ATTENTION' : 'NOMINAL',
      value: `${Math.round(environment.airTempC)}°C`,
      delta: deltaLabel(environment.airTempC, previousEnvironment?.airTempC, '°C'),
      tone: airTone,
      deltaTone: airTone,
      borderTone: airTone === 'error' ? 'error' : airTone === 'warning' ? 'warning' : 'default',
    },
    {
      id: 'hygro',
      label: 'HYGRO.',
      icon: 'water-percent',
      statusLabel: hygroTone === 'error' ? 'TRÈS SEC' : hygroTone === 'warning' ? 'SEC' : 'NOMINAL',
      value: `${Math.round(environment.humidityPct)}%`,
      delta: deltaLabel(environment.humidityPct, previousEnvironment?.humidityPct, '%'),
      tone: hygroTone,
      deltaTone: hygroTone === 'error' ? 'error' : 'primary',
      borderTone: hygroTone === 'error' ? 'error' : hygroTone === 'warning' ? 'warning' : 'default',
    },
    {
      id: 'vent',
      label: 'VENT',
      icon: 'weather-windy',
      statusLabel: windTone === 'error' ? 'RAFALES' : windTone === 'warning' ? 'VENT FORT' : 'NOMINAL',
      value: `${Math.round(environment.windKmh)} km/h`,
      delta: environment.windDirection || 'STABLE',
      tone: windTone,
      deltaTone: 'primary',
      borderTone: windTone === 'error' ? 'error' : windTone === 'warning' ? 'warning' : 'default',
    },
  ];
}

export function buildBiometricGauges(telemetry: Telemetry | null): BiometricGauge[] {
  if (!telemetry) return [];

  const { physiology } = telemetry;
  const hrTone: TelemetryTone =
    physiology.heartRateBpm >= 130 ? 'error' : physiology.heartRateBpm >= 105 ? 'warning' : 'success';
  const hydrationTone: TelemetryTone =
    physiology.hydrationPct <= 60 ? 'error' : physiology.hydrationPct <= 75 ? 'warning' : 'success';
  const vigilanceTone: TelemetryTone =
    physiology.vigilanceScore <= 50 ? 'error' : physiology.vigilanceScore <= 75 ? 'warning' : 'success';

  return [
    {
      id: 'hr',
      label: 'POULS',
      value: `${Math.round(physiology.heartRateBpm)}`,
      unit: 'bpm',
      strokeColor: TONE_STROKE[hrTone],
      progress: Math.min(1, physiology.heartRateBpm / 200),
      valueTone: hrTone,
      unitTone: 'muted',
    },
    {
      id: 'pace',
      label: 'CADENCE',
      value: physiology.cadenceKmh.toFixed(1),
      unit: 'km/h',
      strokeColor: TONE_STROKE.primary,
      progress: Math.min(1, physiology.cadenceKmh / 8),
      valueTone: 'primary',
      unitTone: 'muted',
    },
    {
      id: 'hyd',
      label: 'HYDRAT.',
      value: `${Math.round(physiology.hydrationPct)}%`,
      unit: physiology.hydrationPct <= 75 ? 'BOIRE' : 'OK',
      strokeColor: TONE_STROKE[hydrationTone],
      progress: Math.min(1, physiology.hydrationPct / 100),
      valueTone: hydrationTone,
      unitTone: hydrationTone,
    },
    {
      id: 'vig',
      label: 'VIGILANCE',
      value: `${Math.round(physiology.vigilanceScore)}`,
      unit: '/ 100',
      strokeColor: TONE_STROKE[vigilanceTone],
      progress: Math.min(1, physiology.vigilanceScore / 100),
      valueTone: vigilanceTone,
      unitTone: 'muted',
    },
  ];
}

function itemSubtitle(item: MissionChecklist['items'][number] | undefined): string {
  if (!item) return '';
  if (item.key === 'water') {
    return `${item.quantity}L / ${item.requiredQuantity}L requis`;
  }
  if (typeof item.batteryPct === 'number') {
    return `Batterie ${item.batteryPct}%`;
  }
  return item.notes || `${item.quantity}${item.unit}`;
}

function badgeForIssue(issues: string[]): { label: string; tone: TelemetryTone } {
  if (issues.length === 0) return { label: 'Opérationnel', tone: 'success' };
  const first = issues[0].toLowerCase();
  if (first.includes('absent')) return { label: 'ABSENT', tone: 'error' };
  if (first.includes('non opérationnel')) return { label: 'INACTIF', tone: 'error' };
  if (first.includes('batterie')) return { label: 'BATTERIE', tone: 'warning' };
  if (first.includes('quantité')) return { label: 'QUANTITÉ', tone: 'warning' };
  return { label: 'À VÉRIFIER', tone: 'warning' };
}

function itemView(checklist: MissionChecklist | undefined, key: string) {
  const item = checklist?.items.find((candidate) => candidate.key === key);
  const evaluation = checklist?.compliance.itemStatuses.find((status) => status.key === key);

  if (!item) {
    return {
      checked: false,
      subtitle: 'Hors profil de sortie',
      status: { label: 'N/A', tone: 'primary' as TelemetryTone },
      weightKg: 0,
    };
  }

  return {
    checked: evaluation?.status === 'ok',
    subtitle: itemSubtitle(item),
    status: badgeForIssue(evaluation?.issues ?? []),
    weightKg: item.weightKg,
  };
}

export function buildChecklistItems(
  shortWalk: MissionChecklist | undefined,
  raid: MissionChecklist | undefined
): ChecklistItem[] {
  const keys: string[] = [];
  for (const checklist of [shortWalk, raid]) {
    for (const item of checklist?.items ?? []) {
      if (!keys.includes(item.key)) keys.push(item.key);
    }
  }

  return keys.map((key) => {
    const short = itemView(shortWalk, key);
    const long = itemView(raid, key);
    const item = raid?.items.find((candidate) => candidate.key === key)
      ?? shortWalk?.items.find((candidate) => candidate.key === key);

    return {
      id: key,
      title: item?.title ?? key,
      subtitleShort: short.subtitle,
      subtitleRaid: long.subtitle,
      icon: CHECKLIST_ICONS[key] ?? 'inventory-2',
      checkedShort: short.checked,
      checkedRaid: long.checked,
      statusShort: short.status,
      statusRaid: long.status,
      weightKg: item?.weightKg ?? 0,
    };
  });
}

function campProtocol(task: CampTaskApi): CampProtocolItem {
  const readyNote = task.lastDoneAt
    ? `Validé • ${task.note}`
    : task.note;

  return {
    id: task.key,
    title: task.title,
    subtitle: task.note,
    subtitleDone: readyNote,
    icon: CAMP_ICONS[task.key] ?? 'check-circle-outline',
    checked: task.done,
    pendingStatus:
      task.key === 'wind-check'
        ? { label: 'NOMINAL', tone: 'primary' }
        : { label: 'À FAIRE', tone: 'warning' },
    doneStatus: { label: 'VALIDÉ', tone: 'success' },
  };
}

export function buildCampProtocols(checklist: MissionChecklist | undefined): CampProtocolItem[] {
  return (checklist?.campTasks ?? []).map(campProtocol);
}

export function checklistMode(mode: 'short' | 'raid'): ChecklistMode {
  return mode === 'short' ? 'short_walk' : 'raid_4_days';
}

export function formatLatency(frames: StarCommandFrame[]): string {
  const latencies = frames
    .map((frame) => frame.link.latencyMs)
    .filter((latency): latency is number => typeof latency === 'number');

  if (latencies.length === 0) return '—';
  return `${(latencies[0] / 1000).toFixed(1)}s`;
}

export function formatCoordinates(position: Telemetry['position'] | undefined): string {
  if (!position) return '—';
  const format = (value: number, positive: string, negative: string) => {
    const hemisphere = value >= 0 ? positive : negative;
    const absolute = Math.abs(value);
    const degrees = Math.floor(absolute);
    const minutes = Math.floor((absolute - degrees) * 60);
    const seconds = Math.round(((absolute - degrees) * 60 - minutes) * 60);
    return `${degrees}°${String(minutes).padStart(2, '0')}'${String(seconds).padStart(2, '0')}"${hemisphere}`;
  };
  return `${format(position.lat, 'N', 'S')} • ${format(position.lng, 'E', 'O')}`;
}

export function buildStarCommandStream(telemetry: Telemetry | null): string {
  if (!telemetry) return '';
  return JSON.stringify({
    id: 'SOLVIA',
    hr: Math.round(telemetry.physiology.heartRateBpm),
    vig: Math.round(telemetry.physiology.vigilanceScore),
    hyd: Math.round(telemetry.physiology.hydrationPct),
    gps: `${telemetry.position.lat.toFixed(3)},${telemetry.position.lng.toFixed(3)}`,
    tx: telemetry.risk.heatstrokeRisk ? 'ALERTE' : 'OK',
  });
}
