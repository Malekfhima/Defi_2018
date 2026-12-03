import mongoose from 'mongoose';
import { env } from './env.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function dbStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    readyState: mongoose.connection.readyState,
    status: states[mongoose.connection.readyState] ?? 'unknown',
    name: mongoose.connection.name ?? null,
  };
}

/**
 * Connexion MongoDB avec plusieurs tentatives.
 * Si MongoDB n'est pas démarré, le serveur HTTP démarre quand même en mode
 * dégradé : les routes métier répondent 503 (message explicite) et la télémétrie
 * est recalculée dès que la connexion est rétablie, sans redémarrer le process.
 */
export async function connectDB({ retries = 5, delayMs = 3000 } = {}) {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    console.log(`[db] MongoDB connecté → ${mongoose.connection.name}`);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB déconnecté. Le serveur reste actif en mode dégradé.');
  });
  mongoose.connection.on('error', (error) => {
    console.error(`[db] Erreur MongoDB : ${error.message}`);
  });

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      });
      return true;
    } catch (error) {
      console.error(
        `[db] Tentative ${attempt}/${retries} échouée (${env.mongoUri}) : ${error.message}`
      );
      if (attempt < retries) await sleep(delayMs);
    }
  }

  console.error(
    '[db] MongoDB indisponible. Démarrage en mode dégradé : les routes /api métier ' +
      'répondent 503 tant que la base n’est pas joignable. Démarrez MongoDB ' +
      '(ex. `mongod --dbpath ./data`) puis redémarrez le serveur.'
  );
  return false;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
