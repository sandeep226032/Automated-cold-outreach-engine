import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// ── Schema ────────────────────────────────────────────────────────────────────
const envSchema = z.object({
  OCEAN_API_KEY: z.string().min(1, 'OCEAN_API_KEY is required'),
  PROSPEO_API_KEY: z.string().min(1, 'PROSPEO_API_KEY is required'),
  SMTP_HOST: z.string().default('smtp-relay.brevo.com'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().min(1, 'SMTP_USER is required'),
  SMTP_PASS: z.string().min(1, 'SMTP_PASS is required'),
  SENDER_EMAIL: z.string().email('SENDER_EMAIL must be a valid email'),
  SENDER_NAME: z.string().min(1, 'SENDER_NAME is required'),

  OCEAN_MAX_RESULTS: z.coerce.number().int().positive().default(2),
  PROSPEO_MAX_PER_COMPANY: z.coerce.number().int().positive().default(1),



  SKIP_CHECKPOINT: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),

  DRY_RUN: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
});

// ── Parse & Validate ──────────────────────────────────────────────────────────

let config;

try {
  config = envSchema.parse(process.env);
} catch (err) {
  const issues = err.issues
    ?.map((e) => `  • ${e.path.join('.')}: ${e.message}`)
    .join('\n');

  console.error(
    '\n[CONFIG ERROR] Missing or invalid environment variables:\n' +
      issues
  );

  console.error(
    '\nCopy .env.example to .env and fill in your API keys.\n'
  );

  process.exit(1);
}

export default config;