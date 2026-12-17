const MODE: string | null = String(process.env.ENV_MODE) || null;
const API: number | null = Number(process.env.API_PORT) || null;
const DATABASE_URL: string | null = String(process.env.DATABASE_URL) || null;
const JWT_ACCESS_SECRET: string | null = process.env.JWT_ACCESS_SECRET || null;
const JWT_REFRESH_SECRET: string | null = process.env.JWT_REFRESH_SECRET || null;
const JWT_ACCESS_EXPIRATION: string = process.env.JWT_ACCESS_EXPIRATION || "15m";
const JWT_REFRESH_EXPIRATION: string = process.env.JWT_REFRESH_EXPIRATION || "7d";
const FIREBASE_SERVICE_ACCOUNT: string | null =
  String(process.env.FIREBASE_SERVICE_ACCOUNT) || null;
const FIREBASE_STORAGE_BUCKET: string | null = String(process.env.FIREBASE_STORAGE_BUCKET) || null;
const ALLOWED_ORIGINS_RAW: string | null = process.env.ALLOWED_ORIGINS || null;
const COOKIE_DOMAIN: string | null = process.env.COOKIE_DOMAIN || null;
const GITHUB_CLIENT_ID: string | null = process.env.GITHUB_CLIENT_ID || null;
const GITHUB_CLIENT_SECRET: string | null = process.env.GITHUB_CLIENT_SECRET || null;
const GITHUB_CALLBACK_URL: string | null = process.env.GITHUB_CALLBACK_URL || null;
const GOOGLE_CLIENT_ID: string | null = process.env.GOOGLE_CLIENT_ID || null;
const GOOGLE_CLIENT_SECRET: string | null = process.env.GOOGLE_CLIENT_SECRET || null;
const GOOGLE_CALLBACK_URL: string | null = process.env.GOOGLE_CALLBACK_URL || null;
const FRONTEND_URL: string | null = process.env.FRONTEND_URL || null;

if (
  MODE == null ||
  API == null ||
  DATABASE_URL == null ||
  JWT_ACCESS_SECRET == null ||
  JWT_REFRESH_SECRET == null ||
  FIREBASE_SERVICE_ACCOUNT == null ||
  FIREBASE_STORAGE_BUCKET == null ||
  ALLOWED_ORIGINS_RAW == null
) {
  throw Error(
    "!!!!!!! Environment Variables misconfigured:\\n Variables required\\n - ENV_MODE\\n - API_PORT\\n - DATABASE_URL\\n - JWT_ACCESS_SECRET\\n - JWT_REFRESH_SECRET\\n - FIREBASE_SERVICE_ACCOUNT\\n - FIREBASE_STORAGE_BUCKET\\n - ALLOWED_ORIGINS",
  );
}

export default {
  MODE: MODE,
  API: API,
  DATABASE_URL: DATABASE_URL,
  JWT_ACCESS_SECRET: JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRATION: JWT_ACCESS_EXPIRATION,
  JWT_REFRESH_EXPIRATION: JWT_REFRESH_EXPIRATION,
  FIREBASE_SERVICE_ACCOUNT: FIREBASE_SERVICE_ACCOUNT,
  FIREBASE_STORAGE_BUCKET: FIREBASE_STORAGE_BUCKET,
  ALLOWED_ORIGINS: ALLOWED_ORIGINS_RAW.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
  COOKIE_DOMAIN: COOKIE_DOMAIN,
  GITHUB_CLIENT_ID: GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: GITHUB_CLIENT_SECRET,
  GITHUB_CALLBACK_URL: GITHUB_CALLBACK_URL,
  GOOGLE_CLIENT_ID: GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: GOOGLE_CALLBACK_URL,
  FRONTEND_URL: FRONTEND_URL,
};
