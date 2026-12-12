import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://scgrwjbrhzwcwomcgfvt.supabase.co';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

function resolveValidatedSupabaseUrl(): string | null {
  const raw = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.endsWith('.supabase.co')) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function getSupabaseServerKey(): string {
  return (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_API_KEY ||
    ''
  ).trim();
}

export function isSupabaseConfigured(): boolean {
  return Boolean(resolveValidatedSupabaseUrl() && getSupabaseServerKey());
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = resolveValidatedSupabaseUrl();
  const secretKey = getSupabaseServerKey();

  if (!url || !secretKey) {
    return null;
  }

  const configKey = `${url}:${secretKey.length}`;
  if (cachedClient && cachedConfigKey === configKey) {
    return cachedClient;
  }

  cachedClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedConfigKey = configKey;
  return cachedClient;
}

export interface SupabaseAppointmentRow {
  token_id: string;
  hospital_id: string;
  hospital_name: string;
  hospital_area: string;
  department_id: string;
  patient_name: string;
  age: number;
  phone: string;
  time_slot: string;
  booked_at: string;
  source: 'web_form' | 'chatbot';
}

export interface SaveAppointmentResult {
  ok: boolean;
  savedToSupabase: boolean;
  code?: 'NOT_CONFIGURED' | 'TABLE_MISSING' | 'AUTH_ERROR' | 'RLS_BLOCKED' | 'DB_ERROR';
  message?: string;
}

export async function saveAppointmentToSupabase(
  row: SupabaseAppointmentRow
): Promise<SaveAppointmentResult> {
  const client = getSupabaseServerClient();
  if (!client) {
    return {
      ok: false,
      savedToSupabase: false,
      code: 'NOT_CONFIGURED',
      message:
        'Supabase key is not set yet. Open Settings > Secrets, add SUPABASE_SECRET_KEY with your Supabase secret key, and try again.',
    };
  }

  try {
    const { error } = await client.from('appointments').insert([row]);
    if (error) {
      const errCode = String(error.code || '');
      const errMsg = String(error.message || '');
      const lowerMsg = errMsg.toLowerCase();
      console.error('[Supabase Insert Error]', { code: errCode, message: errMsg });

      if (
        errCode === '42P01' ||
        errCode === 'PGRST205' ||
        lowerMsg.includes('could not find the table') ||
        lowerMsg.includes('does not exist')
      ) {
        return {
          ok: false,
          savedToSupabase: false,
          code: 'TABLE_MISSING',
          message:
            'The `appointments` table does not exist in Supabase yet. Run the SQL setup script in your Supabase SQL Editor first.',
        };
      }

      if (errCode === '42501' || lowerMsg.includes('row-level security')) {
        return {
          ok: false,
          savedToSupabase: false,
          code: 'RLS_BLOCKED',
          message:
            'Supabase Row Level Security blocked the insert. Make sure SUPABASE_SECRET_KEY uses your Supabase Secret key (sb_secret_... or service_role), not the public/anon key.',
        };
      }

      if (
        lowerMsg.includes('invalid api key') ||
        lowerMsg.includes('jwt') ||
        lowerMsg.includes('unauthorized') ||
        lowerMsg.includes('forbidden')
      ) {
        return {
          ok: false,
          savedToSupabase: false,
          code: 'AUTH_ERROR',
          message:
            'Supabase rejected the API key. Double-check SUPABASE_SECRET_KEY in Settings > Secrets (remove any extra spaces or quotes).',
        };
      }

      return {
        ok: false,
        savedToSupabase: false,
        code: 'DB_ERROR',
        message:
          'Could not save appointment to Supabase. Please verify your SUPABASE_SECRET_KEY and `appointments` table columns.',
      };
    }

    return { ok: true, savedToSupabase: true };
  } catch (err) {
    console.error('[Supabase Connection Error]', err);
    return {
      ok: false,
      savedToSupabase: false,
      code: 'DB_ERROR',
      message: 'Could not reach Supabase from the server. Please verify SUPABASE_URL and try again.',
    };
  }
}
