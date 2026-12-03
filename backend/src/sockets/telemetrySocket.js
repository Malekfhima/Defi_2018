import { Telemetry } from '../models/Telemetry.js';
import { recallRobot } from '../services/simulator.js';
import { confirmVigilance } from '../services/vigilanceService.js';

const ROOMS = ['cockpit', 'star-command'];

export function emitToAll(io, event, payload) {
  if (io) io.emit(event, payload);
}

export function initTelemetrySocket(io) {
  io.on('connection', async (socket) => {
    console.log(`[socket] Connexion ${socket.id}`);

    socket.emit('connection:ready', {
      socketId: socket.id,
      serverTime: new Date().toISOString(),
      rooms: ROOMS,
      events: [
        'telemetry:update',
        'alert:triggered',
        'alert:updated',
        'robot:update',
        'starcommand:frame',
        'checklist:update',
      ],
    });

    try {
      const latest = await Telemetry.findOne().sort({ recordedAt: -1 });
      if (latest) socket.emit('telemetry:update', latest.toPublicJSON());
    } catch (error) {
      console.warn(`[socket] Snapshot télémétrie indisponible : ${error.message}`);
    }

    socket.on('room:join', (payload = {}, ack) => {
      const room = typeof payload === 'string' ? payload : payload.room;
      if (!ROOMS.includes(room)) {
        const error = `Room inconnue : ${room}. Valeurs acceptées : ${ROOMS.join(', ')}.`;
        if (typeof ack === 'function') ack({ ok: false, error });
        else socket.emit('error:command', { error: 'INVALID_ROOM', message: error });
        return;
      }
      socket.join(room);
      if (typeof ack === 'function') ack({ ok: true, room });
    });

    socket.on('robot:command', async (payload = {}, ack) => {
      try {
        const action = payload.action ?? 'recall';
        if (action !== 'recall') {
          throw Object.assign(new Error(`Commande robot non supportée : ${action}`), {
            statusCode: 400,
          });
        }

        const result = await recallRobot({
          io,
          robotId: payload.robot ?? 'qrX16',
          destination: payload.destination ?? 'helipad',
          trigger: 'operator',
          reason: payload.reason ?? 'Commande opérateur depuis le cockpit',
        });

        if (typeof ack === 'function') ack({ ok: true, data: result });
      } catch (error) {
        console.error(`[socket] Commande robot échouée : ${error.message}`);
        if (typeof ack === 'function') {
          ack({ ok: false, error: error.message });
        }
        socket.emit('error:command', {
          error: 'ROBOT_COMMAND_FAILED',
          message: error.message,
        });
      }
    });

    socket.on('vigilance:ack', async (payload = {}, ack) => {
      try {
        const result = await confirmVigilance(io, {
          score: typeof payload.score === 'number' ? payload.score : 88,
          ...(payload.operator ? { operator: payload.operator } : {}),
        });
        if (typeof ack === 'function') ack({ ok: result.confirmed, data: result });
      } catch (error) {
        console.error(`[socket] Confirmation de vigilance échouée : ${error.message}`);
        if (typeof ack === 'function') ack({ ok: false, error: error.message });
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[socket] Déconnexion ${socket.id} (${reason})`);
    });
  });
}
