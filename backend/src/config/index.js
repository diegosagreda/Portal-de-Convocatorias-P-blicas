const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const rootDir = path.resolve(__dirname, '..', '..');

function integerFromEnv(name, fallback) {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const databasePath = process.env.DATABASE_PATH || './data/portal.db';

const config = {
  env: process.env.NODE_ENV || 'development',
  port: integerFromEnv('PORT', 3000),
  jwt: {
    secret: process.env.JWT_SECRET || 'change-me-in-local-development',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  database: {
    path: path.isAbsolute(databasePath) ? databasePath : path.join(rootDir, databasePath),
  },
  socrata: {
    baseUrl: process.env.SOCRATA_BASE_URL || 'https://www.datos.gov.co/resource/p6dx-8zbt.json',
    appToken: process.env.SOCRATA_APP_TOKEN || '',
    timeoutMs: integerFromEnv('REQUEST_TIMEOUT_MS', 10000),
    defaultPageSize: integerFromEnv('DEFAULT_PAGE_SIZE', 10),
    maxPageSize: integerFromEnv('MAX_PAGE_SIZE', 50),
    cacheTtlMs: integerFromEnv('SOCRATA_CACHE_TTL_MS', 5 * 60 * 1000),
    countCacheTtlMs: integerFromEnv('SOCRATA_COUNT_CACHE_TTL_MS', 10 * 60 * 1000),
    cacheMaxEntries: integerFromEnv('SOCRATA_CACHE_MAX_ENTRIES', 120),
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  },
};

module.exports = config;
