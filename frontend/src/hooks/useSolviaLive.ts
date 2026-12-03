import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

import {
  api,
  ApiError,
  SOCKET_URL,
  type AlertRecord,
  type ChecklistItemPatch,
  type ChecklistMode,
  type MissionChecklist,
  type StarCommandFrame,
  type Telemetry,
} from '../api/solvia';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return (error as Error)?.message ?? 'Erreur inconnue';
}

function mergeAlert(alerts: AlertRecord[], alert: AlertRecord): AlertRecord[] {
  if (!alert || !alert._id) return alerts;
  const next = alerts.filter((candidate) => candidate._id !== alert._id);
  if (alert.status === 'active') next.unshift(alert);
  return next;
}

function mergeFrame(frames: StarCommandFrame[], frame: StarCommandFrame): StarCommandFrame[] {
  if (!frame || !frame.frameId) return frames;
  const next = frames.filter((candidate) => candidate.frameId !== frame.frameId);
  next.unshift(frame);
  return next.slice(0, 12);
}

export interface SolviaLive {
  /** Au moins un appel REST a abouti. */
  online: boolean;
  socketConnected: boolean;
  error: string | null;
  telemetry: Telemetry | null;
  previousTelemetry: Telemetry | null;
  alerts: AlertRecord[];
  frames: StarCommandFrame[];
  checklists: Partial<Record<ChecklistMode, MissionChecklist>>;

  refresh: () => Promise<void>;
  toggleItem: (mode: ChecklistMode, key: string, patch: ChecklistItemPatch) => Promise<void>;
  toggleCampTask: (mode: ChecklistMode, key: string, done: boolean) => Promise<void>;
  simulateAlert: (
    type: 'heatstroke' | 'snake' | 'vigilance' | 'equipment_warning' | 'clear'
  ) => Promise<void>;
  acknowledgeAlert: (id: string) => Promise<void>;
  recallMule: () => Promise<void>;
  syncStarCommand: () => Promise<void>;
  startVigilance: () => Promise<void>;
  confirmVigilance: () => Promise<void>;
}

/**
 * Couche temps réel du cockpit : snapshot REST au démarrage puis flux Socket.io
 * (`telemetry:update`, `alert:*`, `checklist:update`, `starcommand:frame`).
 * En cas d'API injoignable, `online` reste false et l'interface retombe sur les
 * données de démonstration locales.
 */
export function useSolviaLive(): SolviaLive {
  const [online, setOnline] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [previousTelemetry, setPreviousTelemetry] = useState<Telemetry | null>(null);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [frames, setFrames] = useState<StarCommandFrame[]>([]);
  const [checklists, setChecklists] = useState<Partial<Record<ChecklistMode, MissionChecklist>>>({});

  const socketRef = useRef<Socket | null>(null);
  const mountedRef = useRef(true);
  const lastTelemetryRef = useRef<Telemetry | null>(null);

  const applyTelemetry = useCallback((next: Telemetry) => {
    const current = lastTelemetryRef.current;
    if (current && current.id === next.id) return;
    if (current) setPreviousTelemetry(current);
    lastTelemetryRef.current = next;
    setTelemetry(next);
  }, []);

  const refresh = useCallback(async () => {
    const results = await Promise.allSettled([
      api.latestTelemetry(),
      api.activeAlerts(),
      api.frames(),
      api.checklist('short_walk'),
      api.checklist('raid_4_days'),
    ]);

    if (!mountedRef.current) return;

    const [latest, active, frameList, shortWalk, raid] = results;
    let reached = false;

    if (latest.status === 'fulfilled') {
      reached = true;
      applyTelemetry(latest.value.data);
    }
    if (active.status === 'fulfilled') {
      reached = true;
      setAlerts(active.value.data);
    }
    if (frameList.status === 'fulfilled') {
      reached = true;
      setFrames(frameList.value.data);
    }
    if (shortWalk.status === 'fulfilled' || raid.status === 'fulfilled') {
      reached = true;
      setChecklists((current) => ({
        ...current,
        ...(shortWalk.status === 'fulfilled' ? { short_walk: shortWalk.value.data } : {}),
        ...(raid.status === 'fulfilled' ? { raid_4_days: raid.value.data } : {}),
      }));
    }

    setOnline(reached);
    if (!reached) {
      const failure = results.find(
        (result): result is PromiseRejectedResult => result.status === 'rejected'
      );
      setError(failure ? errorMessage(failure.reason) : 'API Solvia injoignable.');
    } else {
      setError(null);
    }
  }, [applyTelemetry]);

  useEffect(() => {
    mountedRef.current = true;

    let socket: Socket | null = null;
    try {
      socket = io(SOCKET_URL, { reconnection: true, timeout: 8000 });
      socketRef.current = socket;

      socket.on('connect', () => {
        if (!mountedRef.current) return;
        setSocketConnected(true);
        void refresh();
      });
      socket.on('disconnect', () => {
        if (mountedRef.current) setSocketConnected(false);
      });
      socket.on('connect_error', () => {
        if (mountedRef.current) setSocketConnected(false);
      });

      socket.on('telemetry:update', (next: Telemetry) => {
        if (!mountedRef.current) return;
        setOnline(true);
        applyTelemetry(next);
      });
      socket.on('alert:triggered', (alert: AlertRecord) => {
        if (!mountedRef.current) return;
        setAlerts((current) => mergeAlert(current, alert));
      });
      socket.on('alert:updated', (alert: AlertRecord) => {
        if (!mountedRef.current) return;
        setAlerts((current) => mergeAlert(current, alert));
      });
      socket.on('checklist:update', (checklist: MissionChecklist) => {
        if (!mountedRef.current || !checklist?.mode) return;
        setChecklists((current) => ({ ...current, [checklist.mode]: checklist }));
      });
      socket.on('starcommand:frame', (frame: StarCommandFrame) => {
        if (!mountedRef.current) return;
        setFrames((current) => mergeFrame(current, frame));
      });
    } catch (socketError) {
      setError(errorMessage(socketError));
    }

    void refresh();
    const poll = setInterval(() => {
      void refresh();
    }, 30000);

    return () => {
      mountedRef.current = false;
      clearInterval(poll);
      socketRef.current = null;
      socket?.disconnect();
    };
  }, [applyTelemetry, refresh]);

  const toggleItem = useCallback(
    async (mode: ChecklistMode, key: string, patch: ChecklistItemPatch) => {
      try {
        const response = await api.updateChecklistItem(mode, key, patch);
        if (!mountedRef.current) return;
        setChecklists((current) => ({ ...current, [response.data.mode]: response.data }));
        setOnline(true);
      } catch (updateError) {
        if (mountedRef.current) setError(errorMessage(updateError));
        throw updateError;
      }
    },
    []
  );

  const toggleCampTask = useCallback(
    async (mode: ChecklistMode, key: string, done: boolean) => {
      try {
        const response = await api.updateCampTask(mode, key, done);
        if (!mountedRef.current) return;
        setChecklists((current) => ({ ...current, [response.data.mode]: response.data }));
        setOnline(true);
      } catch (updateError) {
        if (mountedRef.current) setError(errorMessage(updateError));
        throw updateError;
      }
    },
    []
  );

  const simulateAlert = useCallback<SolviaLive['simulateAlert']>(async (type) => {
    await api.simulateAlert(type);
    await refresh();
  }, [refresh]);

  const acknowledgeAlert = useCallback(async (id: string) => {
    try {
      const response = await api.acknowledgeAlert(id);
      setAlerts((current) => mergeAlert(current, response.data));
    } catch (ackError) {
      if (mountedRef.current) setError(errorMessage(ackError));
    }
  }, []);

  const recallMule = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      throw new Error("Liaison temps réel indisponible — impossible de commander la mule.");
    }
    await new Promise<void>((resolve, reject) => {
      socket.timeout(6000).emit(
        'robot:command',
        { robot: 'qrX16', action: 'recall', destination: 'helipad' },
        (timeoutError: Error | null, response?: { ok: boolean; error?: string }) => {
          if (timeoutError) {
            reject(new Error("La mule n'a pas acquitté la commande."));
            return;
          }
          if (!response?.ok) {
            reject(new Error(response?.error ?? 'Commande refusée par la mule.'));
            return;
          }
          resolve();
        }
      );
    });
  }, []);

  const syncStarCommand = useCallback(async () => {
    await api.syncStarCommand();
    const response = await api.frames();
    if (mountedRef.current) setFrames(response.data);
  }, []);

  const startVigilance = useCallback(async () => {
    await api.vigilanceCheck('start');
    const response = await api.frames();
    if (mountedRef.current) setFrames(response.data);
  }, []);

  const confirmVigilance = useCallback(async () => {
    await api.vigilanceCheck('confirm');
    const response = await api.frames();
    if (mountedRef.current) setFrames(response.data);
  }, []);

  return {
    online,
    socketConnected,
    error,
    telemetry,
    previousTelemetry,
    alerts,
    frames,
    checklists,
    refresh,
    toggleItem,
    toggleCampTask,
    simulateAlert,
    acknowledgeAlert,
    recallMule,
    syncStarCommand,
    startVigilance,
    confirmVigilance,
  };
}
