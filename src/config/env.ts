// Centralized, validated environment configuration.
// Read env vars here once; the rest of the app imports `env` instead of
// touching `process.env` directly.

const REQUIRED_ENV = ['JWT_SECRET', 'API_KEY'] as const
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`)
}

// MongoDB connection string. Prefer MONGODB_URL: Neon's CLI (`neon deploy` /
// `neon env pull`) writes its own Postgres URL into DATABASE_URL. DATABASE_URL
// is only accepted as a fallback when it is actually a MongoDB URL.
const legacyDatabaseUrl = process.env.DATABASE_URL ?? ''
const mongodbUrl =
  process.env.MONGODB_URL ?? (legacyDatabaseUrl.startsWith('mongodb') ? legacyDatabaseUrl : '')
if (!mongodbUrl) {
  throw new Error('Missing required environment variable: MONGODB_URL (a mongodb:// or mongodb+srv:// URL)')
}

// Neon Object Storage endpoint (injected by `neon env pull` / `neon deploy`).
const storageEndpoint = (process.env.AWS_ENDPOINT_URL_S3 ?? '').replace(/\/+$/, '')
const storageBucket = process.env.STORAGE_BUCKET ?? 'uploads'

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  databaseUrl: mongodbUrl,
  logLevel: process.env.LOG_LEVEL ?? 'info',
  jwtSecret: process.env.JWT_SECRET ?? '',
  apiKey: process.env.API_KEY ?? '',
  // Comma-separated list of allowed CORS origins (production frontend URLs).
  frontendUrls: process.env.FRONTEND_URLS ?? '',
  // Optional deploy hook URL (Vercel/Netlify/Cloudflare) for the Publish Site button.
  deployHookUrl: process.env.DEPLOY_HOOK_URL ?? '',
  // AI assistant — Groq. Optional GROQ_MODEL overrides the primary model.
  groqApiKey: process.env.GROQ_API_KEY ?? '',
  groqModel: process.env.GROQ_MODEL ?? '',
  // Seed credentials — only used when running the seed script.
  seedEmail: process.env.SEED_EMAIL ?? '',
  seedPassword: process.env.SEED_PASSWORD ?? '',
  // Production deploy URL — used as the OpenAPI server url when set.
  prodUrl: process.env.PROD_URL ?? '',
  // Appwrite keepalive — pings your Appwrite project so it doesn't pause.
  appwriteEndpoint: process.env.APPWRITE_ENDPOINT ?? '',
  appwriteProjectId: process.env.APPWRITE_PROJECT_ID ?? '',
  appwriteApiKey: process.env.APPWRITE_API_KEY ?? '',
  // Bucket the keepalive lists files from (a real request counts as activity).
  appwriteBucketId: process.env.APPWRITE_BUCKET_ID ?? process.env.PUBLIC_APPWRITE_BUCKET_ID ?? '',
  // Secret to verify Vercel cron requests.
  cronSecret: process.env.CRON_SECRET ?? '',
  // Neon Object Storage — public_read bucket for portfolio images.
  // AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_REGION are read by the SDK directly.
  storageEndpoint,
  storageBucket,
  // Public base URL of stored objects; override with STORAGE_PUBLIC_BASE_URL to put a CDN in front.
  storagePublicBaseUrl: (
    process.env.STORAGE_PUBLIC_BASE_URL ?? (storageEndpoint ? `${storageEndpoint}/${storageBucket}` : '')
  ).replace(/\/+$/, ''),
} as const

export const isProd = env.nodeEnv === 'production'
