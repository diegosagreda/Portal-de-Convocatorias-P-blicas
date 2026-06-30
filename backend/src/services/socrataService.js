const config = require('../config');
const AppError = require('../utils/AppError');
const { parseLimit, parseOffset, sanitizeFilters } = require('../utils/validators');

const FIELD_MAP = Object.freeze({
  id: 'id_del_proceso',
  alternateId: 'referencia_del_proceso',
  portfolioId: 'id_del_portafolio',
  reference: 'referencia_del_proceso',
  title: 'nombre_del_procedimiento',
  description: 'descripci_n_del_procedimiento',
  entity: 'entidad',
  status: 'estado_del_procedimiento',
  summaryStatus: 'estado_resumen',
  phase: 'fase',
  date: 'fecha_de_publicacion_del',
  alternateDate: 'fecha_de_apertura_efectiva',
  lastPublicationDate: 'fecha_de_ultima_publicaci',
  amount: 'precio_base',
  awardAmount: 'valor_total_adjudicacion',
  url: 'urlproceso',
  modality: 'modalidad_de_contratacion',
  department: 'departamento_entidad',
  city: 'ciudad_entidad',
});

function escapeSoql(value) {
  return String(value).replace(/'/g, "''");
}

function upperLike(field, value) {
  return `upper(${field}) like '%${escapeSoql(value).toUpperCase()}%'`;
}

function buildWhere(filters) {
  const clauses = [];

  if (filters.entidad) {
    clauses.push(upperLike(FIELD_MAP.entity, filters.entidad));
  }

  if (filters.estado) {
    const status = escapeSoql(filters.estado).toUpperCase();
    clauses.push(`(upper(${FIELD_MAP.status}) like '%${status}%' OR upper(${FIELD_MAP.summaryStatus}) like '%${status}%' OR upper(${FIELD_MAP.phase}) like '%${status}%')`);
  }

  if (filters.fechaDesde) {
    const from = `${filters.fechaDesde}T00:00:00.000`;
    clauses.push(`(${FIELD_MAP.date} >= '${from}' OR ${FIELD_MAP.alternateDate} >= '${from}' OR ${FIELD_MAP.lastPublicationDate} >= '${from}')`);
  }

  if (filters.fechaHasta) {
    const to = `${filters.fechaHasta}T23:59:59.999`;
    clauses.push(`(${FIELD_MAP.date} <= '${to}' OR ${FIELD_MAP.alternateDate} <= '${to}' OR ${FIELD_MAP.lastPublicationDate} <= '${to}')`);
  }

  return clauses.join(' AND ');
}

function firstPresent(row, fields) {
  for (const field of fields) {
    const value = row[field];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  return null;
}

function normalizeAmount(value) {
  if (value === null || value === undefined || value === '') return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function normalizeConvocatoria(row) {
  const sourceUrl = row.urlproceso && typeof row.urlproceso === 'object'
    ? row.urlproceso.url
    : row.urlproceso;

  return {
    id: firstPresent(row, [FIELD_MAP.id, FIELD_MAP.alternateId, FIELD_MAP.portfolioId]),
    title: firstPresent(row, [FIELD_MAP.title, FIELD_MAP.description]),
    entity: firstPresent(row, [FIELD_MAP.entity]),
    status: firstPresent(row, [FIELD_MAP.status, FIELD_MAP.summaryStatus, FIELD_MAP.phase]),
    amount: normalizeAmount(firstPresent(row, [FIELD_MAP.amount, FIELD_MAP.awardAmount])),
    publicationDate: firstPresent(row, [FIELD_MAP.date, FIELD_MAP.alternateDate, FIELD_MAP.lastPublicationDate]),
    url: sourceUrl || null,
    raw: row,
  };
}

async function searchConvocatorias(query) {
  const filters = sanitizeFilters(query);
  const limit = parseLimit(query.limit, config.socrata.defaultPageSize, config.socrata.maxPageSize);
  const offset = parseOffset(query.offset);

  const url = new URL(config.socrata.baseUrl);
  url.searchParams.set('$limit', String(limit));
  url.searchParams.set('$offset', String(offset));
  url.searchParams.set('$order', `${FIELD_MAP.date} DESC`);

  const where = buildWhere(filters);
  if (where) {
    url.searchParams.set('$where', where);
  }

  if (filters.q) {
    url.searchParams.set('$q', filters.q);
  }

  const headers = {};
  if (config.socrata.appToken) {
    headers['X-App-Token'] = config.socrata.appToken;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.socrata.timeoutMs);

  let response;
  try {
    response = await fetch(url, {
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    const message = error.name === 'AbortError'
      ? 'Timeout consultando datos.gov.co'
      : 'No fue posible conectar con datos.gov.co';
    throw new AppError(message, 503, 'SOCRATA_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new AppError('datos.gov.co respondió con error', 502, 'SOCRATA_BAD_RESPONSE', {
      status: response.status,
      body: body.slice(0, 500),
    });
  }

  const rows = await response.json();
  if (!Array.isArray(rows)) {
    throw new AppError('Respuesta inesperada de datos.gov.co', 502, 'SOCRATA_INVALID_PAYLOAD');
  }

  return {
    data: rows.map(normalizeConvocatoria),
    meta: {
      source: 'datos.gov.co',
      dataset: 'p6dx-8zbt',
      limit,
      offset,
      filters,
      fields: FIELD_MAP,
    },
  };
}

module.exports = {
  FIELD_MAP,
  normalizeConvocatoria,
  searchConvocatorias,
};
