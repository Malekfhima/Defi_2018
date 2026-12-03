import { isDbConnected } from '../config/db.js';

export function requireDb(req, res, next) {
  if (isDbConnected()) return next();

  res.status(503).json({
    error: 'DATABASE_UNAVAILABLE',
    message:
      'MongoDB n’est pas joignable. Démarrez MongoDB (ex. `mongod --dbpath ./data`) puis réessayez.',
  });
}
