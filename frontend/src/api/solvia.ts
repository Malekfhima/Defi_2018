import { Platform } from 'react-native';

/**
 * URL de l'API Solvia.
 *
 * - Production web (build Expo servi par nginx) : URL vide → appels relatifs
 *   `/api/...` et Socket.io sur la même origine (nginx fait proxy vers l'API).
 * - Développement : http://localhost:4000 (surchargeable via EXPO_PUBLIC_API_URL,
 *   indispensable sur un appareil physique : IP LAN de la machine).
 */
const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const defaultUrl =
  Platform.OS === 'web' && process.env.NODE_ENV === 'production'
    ? ''
    : 'http://localhost:4000';

export const API_BASE_URL = (envUrl ?? defaultUrl).replace(/\/$/, '');
export const SOCKET_URL = API_BASE_URL === '' ? undefined : API_BASE_URL;

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(apiUrl(path), {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });

    const text = await response.text();
    const payload = text ? JSON.parse(text) : null;

    if (!response.ok) {
      throw new ApiError(
        payload?.message ?? `Requête échouée (${response.status})`,
        response.status,
        payload?.error
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if ((error as Error).name === 'AbortError') {
      throw new ApiError("Délai de réponse de l'API dépassé.", 0, 'TIMEOUT');
    }
    throw new ApiError((error as Error).message || 'API Solvia injoignable.', 0, 'OFFLINE');
  } finally {
    clearTimeout(timer);
  }
}

// ── Types de payloads ────────────────────────────────────────────────────────

export type ThermalLevel = 'low' | 'moderate' | 'high' | 'extreme';
export type ChecklistMode = 'short_walk' | 'raid_4_days';

export interface RobotState {
  status: string;
  batteryPct: number;
  mode: string;
  payloadKg: number;
  perimeterM: number;
  distanceToHelipadKm: number;
  lastScanAt: string | null;
  note: string;
}

export interface Telemetry {
  id: string;
  recordedAt: string;
  source: string;
  environment: {
    soilTempC: number;
    airTempC: number;
    humidityPct: number;
    windKmh: number;
    windDirection: string;
  };
  position: {
    lat: number;
    lng: number;
    headingDeg: number;
    distanceToBaseKm: number;
    distanceToHelipadKm: number;
    sector: string;
  };
  robots: { qrX16: RobotState; ch2019: RobotState };
  physiology: {
    heartRateBpm: number;
    cadenceKmh: number;
    hydrationPct: number;
    coreTempC: number;
    vigilanceScore: number;
  };
  risk: {
    thermalLevel: ThermalLevel;
    thermalScore: number;
    heatstrokeRisk: boolean;
    recommendation: string;
    flags: string[];
  };
}

export interface AlertRecord {
  _id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  recommendedAction: string;
  status: 'active' | 'acknowledged' | 'cleared';
  createdAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  escalatedToStarCommand: boolean;
}

export interface StarCommandFrame {
  _id: string;
  frameId: string;
  type: string;
  priority: string;
  sentAt: string;
  link: {
    status: 'queued' | 'transmitting' | 'delivered' | 'failed';
    latencyMs: number | null;
    attempts: number;
    satelliteWindow: string;
  };
  vigilance: {
    status: 'unknown' | 'ok' | 'pending_confirmation' | 'escalated';
    score: number | null;
    responseDeadlineAt: string | null;
  };
  ack: { received: boolean; receivedAt: string | null; operator: string | null; message: string };
}

export interface ChecklistItemApi {
  key: string;
  title: string;
  category: string;
  icon: string;
  weightKg: number;
  present: boolean;
  operational: boolean;
  quantity: number;
  requiredQuantity: number;
  unit: string;
  batteryPct: number | null;
  minBatteryPct: number | null;
  notes: string;
}

export interface CampTaskApi {
  key: string;
  title: string;
  icon: string;
  done: boolean;
  lastDoneAt: string | null;
  note: string;
}

export interface ChecklistCompliance {
  status: 'READY' | 'BLOCKED';
  blockers: string[];
  itemCount: number;
  readyCount: number;
  waterLiters: number;
  requiredWaterLiters: number;
  itemStatuses: { key: string; status: 'ok' | 'blocked'; issues: string[] }[];
  checkedAt: string;
}

export interface MissionChecklist {
  _id: string;
  mode: ChecklistMode;
  label: string;
  durationHours: number;
  requiredWaterLiters: number;
  requiredFoodDays: number;
  items: ChecklistItemApi[];
  campTasks: CampTaskApi[];
  compliance: ChecklistCompliance;
}

export type ChecklistItemPatch = Partial<
  Pick<ChecklistItemApi, 'present' | 'operational' | 'quantity' | 'batteryPct' | 'notes'>
>;

// ── Endpoints ────────────────────────────────────────────────────────────────

export const api = {
  latestTelemetry: () => request<{ data: Telemetry }>('/api/telemetry/latest'),

  activeAlerts: () => request<{ data: AlertRecord[] }>('/api/alerts/active'),

  frames: (limit = 12) =>
    request<{ data: StarCommandFrame[] }>(`/api/star-command/frames?limit=${limit}`),

  checklist: (mode: ChecklistMode) =>
    request<{ data: MissionChecklist }>(`/api/checklist?mode=${mode}`),

  updateChecklistItem: (mode: ChecklistMode, key: string, patch: ChecklistItemPatch) =>
    request<{ data: MissionChecklist }>(
      `/api/checklist/${encodeURIComponent(key)}?mode=${mode}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    ),

  updateCampTask: (mode: ChecklistMode, campTaskKey: string, done: boolean) =>
    request<{ data: MissionChecklist }>(`/api/checklist/${mode}?mode=${mode}`, {
      method: 'PATCH',
      body: JSON.stringify({ campTaskKey, done }),
    }),

  simulateAlert: (type: 'heatstroke' | 'snake' | 'vigilance' | 'equipment_warning' | 'clear') =>
    request<{ message: string }>('/api/alerts/simulate', {
      method: 'POST',
      body: JSON.stringify({ type }),
    }),

  acknowledgeAlert: (id: string, operator = 'Explorateur Solvia') =>
    request<{ data: AlertRecord }>(`/api/alerts/${id}/ack`, {
      method: 'PATCH',
      body: JSON.stringify({ operator }),
    }),

  syncStarCommand: () =>
    request<{ message: string }>('/api/star-command/sync', {
      method: 'POST',
      body: JSON.stringify({ type: 'manual_sync', priority: 'routine', note: 'Synchronisation cockpit' }),
    }),

  vigilanceCheck: (action: 'start' | 'confirm') =>
    request<{ message: string }>('/api/star-command/vigilance-check', {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
};
