import mongoose from 'mongoose';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `Route inconnue : ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || error.status || 500;
  let code = error.code ?? 'INTERNAL_ERROR';
  let message = error.message || 'Erreur interne du serveur.';
  let details;

  if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(error.errors).map((err) => err.message);
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Identifiant invalide : ${error.value}`;
  } else if (error.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    message = 'Ressource déjà existante.';
    details = error.keyValue;
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Corps de requête JSON invalide.';
  }

  if (statusCode >= 500) {
    console.error('[api]', error);
  }

  res.status(statusCode).json({
    error: code,
    message,
    ...(details ? { details } : {}),
  });
}
