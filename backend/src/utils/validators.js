const AppError = require('./AppError');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeString(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function normalizeEmail(value) {
  return normalizeString(value).toLowerCase();
}

function assertRequiredString(value, fieldName) {
  if (!isNonEmptyString(value)) {
    throw new AppError(`${fieldName} es requerido`, 400, 'VALIDATION_ERROR', { field: fieldName });
  }
  return normalizeString(value);
}

function assertEmail(value) {
  const email = normalizeEmail(value);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new AppError('Email inválido', 400, 'VALIDATION_ERROR', { field: 'email' });
  }
  return email;
}

function assertPassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw new AppError('La contraseña debe tener mínimo 8 caracteres', 400, 'VALIDATION_ERROR', { field: 'password' });
  }
  return value;
}

function assertObject(value, fieldName) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(`${fieldName} debe ser un objeto`, 400, 'VALIDATION_ERROR', { field: fieldName });
  }
  return value;
}

function parseLimit(value, fallback, max) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    throw new AppError('limit debe ser un entero positivo', 400, 'VALIDATION_ERROR', { field: 'limit' });
  }
  return Math.min(parsed, max);
}

function parseOffset(value) {
  if (value === undefined || value === null || value === '') return 0;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError('offset debe ser un entero mayor o igual a cero', 400, 'VALIDATION_ERROR', { field: 'offset' });
  }
  return parsed;
}

function normalizeOptionalString(value, maxLength = 250) {
  const normalized = normalizeString(value);
  if (!normalized) return undefined;
  return normalized.slice(0, maxLength);
}

function assertIsoDate(value, fieldName) {
  const normalized = normalizeOptionalString(value, 32);
  if (!normalized) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    throw new AppError(`${fieldName} debe tener formato YYYY-MM-DD`, 400, 'VALIDATION_ERROR', { field: fieldName });
  }
  const date = new Date(`${normalized}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${fieldName} no es una fecha válida`, 400, 'VALIDATION_ERROR', { field: fieldName });
  }
  return normalized;
}

function sanitizeFilters(input = {}) {
  const fechaDesde = input.fechaDesde ?? input.dateFrom;
  const fechaHasta = input.fechaHasta ?? input.dateTo;

  const filters = {
    q: normalizeOptionalString(input.q, 250),
    entidad: normalizeOptionalString(input.entidad ?? input.entity, 250),
    estado: normalizeOptionalString(input.estado ?? input.status, 120),
    departamento: normalizeOptionalString(input.departamento ?? input.department ?? input.departamentoEntidad, 120),
    ciudad: normalizeOptionalString(input.ciudad ?? input.city ?? input.ciudadEntidad, 120),
    fechaDesde: assertIsoDate(fechaDesde, 'fechaDesde'),
    fechaHasta: assertIsoDate(fechaHasta, 'fechaHasta'),
  };

  if (filters.fechaDesde && filters.fechaHasta && filters.fechaDesde > filters.fechaHasta) {
    throw new AppError('fechaDesde no puede ser mayor que fechaHasta', 400, 'VALIDATION_ERROR', { fields: ['fechaDesde', 'fechaHasta'] });
  }

  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined));
}

module.exports = {
  assertEmail,
  assertObject,
  assertPassword,
  assertRequiredString,
  isNonEmptyString,
  normalizeEmail,
  normalizeOptionalString,
  normalizeString,
  parseLimit,
  parseOffset,
  sanitizeFilters,
};
