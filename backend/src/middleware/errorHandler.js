const AppError = require('../utils/AppError');

function notFoundHandler(req, _res, next) {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const isOperational = err instanceof AppError;

  if (!isOperational) {
    // Mantiene logs útiles sin exponer internals al cliente.
    console.error(err);
  }

  res.status(statusCode).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: isOperational ? err.message : 'Error interno del servidor',
      details: err.details || null,
    },
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
