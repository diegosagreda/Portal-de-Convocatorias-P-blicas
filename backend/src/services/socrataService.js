const config = require('../config');
const AppError = require('../utils/AppError');
const { parseLimit, parseOffset, sanitizeFilters } = require('../utils/validators');

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_COUNT_CACHE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_CACHE_MAX_ENTRIES = 120;
const searchCache = new Map();
const searchRequests = new Map();
const countCache = new Map();
const countRequests = new Map();

const FIELD_MAP = Object.freeze({
  id: 'id_del_proceso',
  alternateId: 'referencia_del_proceso',
  portfolioId: 'id_del_portafolio',
  reference: 'referencia_del_proceso',
  title: 'nombre_del_procedimiento',
  description: 'descripci_n_del_procedimiento',
  entity: 'entidad',
  entityNit: 'nit_entidad',
  entityCode: 'codigo_entidad',
  status: 'estado_del_procedimiento',
  summaryStatus: 'estado_resumen',
  phase: 'fase',
  openingStatus: 'estado_de_apertura_del_proceso',
  date: 'fecha_de_publicacion_del',
  alternateDate: 'fecha_de_apertura_efectiva',
  lastPublicationDate: 'fecha_de_ultima_publicaci',
  amount: 'precio_base',
  awardAmount: 'valor_total_adjudicacion',
  url: 'urlproceso',
  modality: 'modalidad_de_contratacion',
  modalityJustification: 'justificaci_n_modalidad_de',
  contractType: 'tipo_de_contrato',
  contractSubtype: 'subtipo_de_contrato',
  duration: 'duracion',
  durationUnit: 'unidad_de_duracion',
  awarded: 'adjudicado',
  department: 'departamento_entidad',
  city: 'ciudad_entidad',
  executionCity: 'ciudad_de_la_unidad_de',
  unitName: 'nombre_de_la_unidad_de',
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

  if (filters.departamento) {
    clauses.push(upperLike(FIELD_MAP.department, filters.departamento));
  }

  if (filters.ciudad) {
    clauses.push(upperLike(FIELD_MAP.city, filters.ciudad));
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

function cleanText(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).replace(/\s+/g, ' ').trim();
  return text || null;
}

function summarizeTitle(value, maxLength = 128) {
  const text = cleanText(value);
  if (!text || text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1).replace(/[\s,.;:-]+\S*$/, '');
  return `${cut || text.slice(0, maxLength - 1)}…`;
}

function summarizeEntity(value) {
  const text = cleanText(value);
  if (!text) return null;

  const acronym = text.match(/\(([A-ZÁÉÍÓÚÑ0-9.-]{2,})\)\s*$/u);
  if (acronym) return acronym[1];

  return text
    .replace(/^DEPARTAMENTO ADMINISTRATIVO NACIONAL DE\s+/i, '')
    .replace(/^ALCALD[IÍ]A MUNICIPAL DE\s+/i, 'Alcaldía de ')
    .replace(/^GOBERNACI[OÓ]N DEL?\s+/i, 'Gobernación de ')
    .slice(0, 72)
    .trim();
}

function normalizeLocation(city, department, executionCity) {
  const primaryCity = cleanText(executionCity) || cleanText(city);
  const normalizedDepartment = cleanText(department)
    ?.replace(/^Distrito Capital de Bogotá$/i, 'Distrito Capital')
    .replace(/^Bogotá D\.C\.$/i, 'Distrito Capital');

  return [primaryCity, normalizedDepartment]
    .filter(Boolean)
    .filter((value, index, items) => items.findIndex((item) => item.toLowerCase() === value.toLowerCase()) === index)
    .join(', ') || null;
}

function normalizeDuration(duration, unit) {
  const value = cleanText(duration);
  if (!value) return null;

  const normalizedUnit = cleanText(unit)
    ?.replace(/\(s\)/gi, 's')
    .replace(/^d[ií]as$/i, 'días')
    .replace(/^d[ií]a$/i, 'día');

  return normalizedUnit ? `${value} ${normalizedUnit}` : value;
}

function normalizeConvocatoria(row) {
  const sourceUrl = row.urlproceso && typeof row.urlproceso === 'object'
    ? row.urlproceso.url
    : row.urlproceso;

  return {
    id: firstPresent(row, [FIELD_MAP.id, FIELD_MAP.alternateId, FIELD_MAP.portfolioId]),
    title: summarizeTitle(firstPresent(row, [FIELD_MAP.title, FIELD_MAP.description])),
    fullTitle: cleanText(firstPresent(row, [FIELD_MAP.title])),
    description: cleanText(firstPresent(row, [FIELD_MAP.description])),
    entity: summarizeEntity(firstPresent(row, [FIELD_MAP.entity])),
    entityFull: cleanText(firstPresent(row, [FIELD_MAP.entity])),
    location: normalizeLocation(row[FIELD_MAP.city], row[FIELD_MAP.department], row[FIELD_MAP.executionCity]),
    modality: cleanText(firstPresent(row, [FIELD_MAP.modality])),
    contractType: cleanText(firstPresent(row, [FIELD_MAP.contractType])),
    status: cleanText(firstPresent(row, [FIELD_MAP.phase, FIELD_MAP.summaryStatus, FIELD_MAP.status])),
    openingStatus: cleanText(firstPresent(row, [FIELD_MAP.openingStatus])),
    procedureStatus: cleanText(firstPresent(row, [FIELD_MAP.status])),
    amount: normalizeAmount(firstPresent(row, [FIELD_MAP.amount, FIELD_MAP.awardAmount])),
    publicationDate: firstPresent(row, [FIELD_MAP.date, FIELD_MAP.alternateDate, FIELD_MAP.lastPublicationDate]),
    duration: normalizeDuration(row[FIELD_MAP.duration], row[FIELD_MAP.durationUnit]),
    awarded: cleanText(firstPresent(row, [FIELD_MAP.awarded])),
    url: sourceUrl || null,
    raw: row,
  };
}

function getCacheSettings() {
  return {
    searchTtlMs: Math.max(config.socrata.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS, 0),
    countTtlMs: Math.max(config.socrata.countCacheTtlMs ?? DEFAULT_COUNT_CACHE_TTL_MS, 0),
    maxEntries: Math.max(config.socrata.cacheMaxEntries ?? DEFAULT_CACHE_MAX_ENTRIES, 1),
  };
}

function pruneCache(cache, maxEntries) {
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
}

function getCachedValue(cache, key, ttlMs) {
  if (ttlMs <= 0) return null;

  const cached = cache.get(key);
  if (!cached) return null;

  if (Date.now() - cached.fetchedAt > ttlMs) {
    cache.delete(key);
    return null;
  }

  cache.delete(key);
  cache.set(key, cached);
  return cached;
}

function setCachedValue(cache, key, value) {
  const { maxEntries } = getCacheSettings();
  cache.set(key, {
    value,
    fetchedAt: Date.now(),
  });
  pruneCache(cache, maxEntries);
}

function getSocrataHeaders() {
  const headers = {};
  if (config.socrata.appToken) {
    headers['X-App-Token'] = config.socrata.appToken;
  }
  return headers;
}

function applyFilterParams(url, filters) {
  const where = buildWhere(filters);
  if (where) {
    url.searchParams.set('$where', where);
  }

  if (filters.q) {
    url.searchParams.set('$q', filters.q);
  }
}

async function fetchSocrataJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.socrata.timeoutMs);

  let response;
  try {
    response = await fetch(url, {
      headers: getSocrataHeaders(),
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

  return response.json();
}

async function searchConvocatorias(query) {
  const filters = sanitizeFilters(query);
  const limit = parseLimit(query.limit, config.socrata.defaultPageSize, config.socrata.maxPageSize);
  const offset = parseOffset(query.offset);
  const cacheKey = JSON.stringify({ filters, limit, offset, order: FIELD_MAP.date });
  const { searchTtlMs } = getCacheSettings();
  const cached = getCachedValue(searchCache, cacheKey, searchTtlMs);

  if (cached) {
    return {
      ...cached.value,
      meta: {
        ...cached.value.meta,
        cached: true,
        fetchedAt: new Date(cached.fetchedAt).toISOString(),
      },
    };
  }

  if (searchRequests.has(cacheKey)) return searchRequests.get(cacheKey);

  const request = (async () => {
    const url = new URL(config.socrata.baseUrl);
    url.searchParams.set('$limit', String(limit));
    url.searchParams.set('$offset', String(offset));
    url.searchParams.set('$order', `${FIELD_MAP.date} DESC`);
    applyFilterParams(url, filters);

    const rows = await fetchSocrataJson(url);
    if (!Array.isArray(rows)) {
      throw new AppError('Respuesta inesperada de datos.gov.co', 502, 'SOCRATA_INVALID_PAYLOAD');
    }

    const result = {
      data: rows.map(normalizeConvocatoria),
      meta: {
        source: 'datos.gov.co',
        dataset: 'p6dx-8zbt',
        limit,
        offset,
        filters,
        fields: FIELD_MAP,
        cached: false,
        fetchedAt: new Date().toISOString(),
      },
    };

    setCachedValue(searchCache, cacheKey, result);
    return result;
  })().finally(() => {
    searchRequests.delete(cacheKey);
  });

  searchRequests.set(cacheKey, request);
  return request;
}

async function countConvocatorias(query = {}) {
  const filters = sanitizeFilters(query);
  const cacheKey = JSON.stringify(filters);
  const { countTtlMs } = getCacheSettings();
  const cached = getCachedValue(countCache, cacheKey, countTtlMs);

  if (cached) {
    return {
      total: cached.value.total,
      cached: true,
      filters,
      fetchedAt: new Date(cached.fetchedAt).toISOString(),
    };
  }

  if (countRequests.has(cacheKey)) return countRequests.get(cacheKey);

  const request = (async () => {
    const url = new URL(config.socrata.baseUrl);
    url.searchParams.set('$select', 'count(*)');
    applyFilterParams(url, filters);

    const rows = await fetchSocrataJson(url);
    const total = Number(rows?.[0]?.count);

    if (!Number.isFinite(total)) {
      throw new AppError('Respuesta inesperada de conteo desde datos.gov.co', 502, 'SOCRATA_INVALID_PAYLOAD');
    }

    setCachedValue(countCache, cacheKey, { total });

    return {
      total,
      cached: false,
      filters,
      fetchedAt: new Date().toISOString(),
    };
  })().finally(() => {
    countRequests.delete(cacheKey);
  });

  countRequests.set(cacheKey, request);
  return request;
}

module.exports = {
  FIELD_MAP,
  countConvocatorias,
  normalizeConvocatoria,
  searchConvocatorias,
};
