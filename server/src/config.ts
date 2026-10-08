import './loadEnv.js';

const DEFAULT_PORT = 3002;
const DEFAULT_CLIENT_ORIGIN = 'http://localhost:5173';
const DEFAULT_MONGODB_DB_NAME = 'watchlog';

function readPort(): number {
  const raw = process.env.PORT;
  if (!raw) {
    return DEFAULT_PORT;
  }

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    console.error('logName=invalidEnvVar, envVar=PORT');
    process.exit(1);
  }

  return parsed;
}

function readRequired(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`logName=requiredEnvVarMissing, envVar=${name}`);
    process.exit(1);
  }

  return value;
}

export const config = {
  nodeEnv: process.env.NODE_ENV?.trim() || 'development',
  port: readPort(),
  clientOrigin: process.env.CLIENT_ORIGIN?.trim() || DEFAULT_CLIENT_ORIGIN,
  sessionSecret: readRequired('SESSION_SECRET'),
  isProduction: (process.env.NODE_ENV?.trim() || 'development') === 'production',
  mongodbUri: readRequired('MONGODB_URI'),
  mongodbDbName:
    process.env.MONGODB_DB_NAME?.trim() || DEFAULT_MONGODB_DB_NAME,
  /** Dev-only: set when corporate TLS inspection breaks Atlas (never in production). */
  mongodbTlsAllowInvalidCertificates:
    process.env.MONGODB_TLS_INSECURE?.trim() === 'true' &&
    (process.env.NODE_ENV?.trim() || 'development') !== 'production',
} as const;
