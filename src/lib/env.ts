/**
 * Public environment variables, validated once with a clear error message.
 *
 * Both values are SAFE to expose to the browser: the publishable key only
 * grants what Row Level Security policies allow. The secret/service-role key
 * must never be prefixed with NEXT_PUBLIC_ and is not used by this app.
 *
 * `process.env.NEXT_PUBLIC_*` must be written out literally so Next.js can
 * inline the values into browser bundles.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and fill it in (see docs/setup.md).`,
    );
  }
  return value;
}

export const env = {
  supabaseUrl: required(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ),
  supabasePublishableKey: required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
} as const;
