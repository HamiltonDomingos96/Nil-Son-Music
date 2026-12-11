import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseEnvValidation {
  isValid: boolean;
  url: string;
  publishableKey: string;
  missing: string[];
  errors: string[];
}

export interface SupabaseConnectionCheckResult {
  ok: boolean;
  configured: boolean;
  message: string;
  status?: number;
}

interface ResolvedSupabaseConfig {
  url: string;
  publishableKey: string;
}

const SUPABASE_CONFIG_ENDPOINT = '/api/config/supabase';

let resolvedConfig: ResolvedSupabaseConfig | null = null;
let supabaseClientInstance: SupabaseClient | null = null;
let pendingInitPromise: Promise<SupabaseClient | null> | null = null;

function isPrivateOrSecretKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('sb_secret_')) {
    return true;
  }

  const parts = trimmed.split('.');
  if (parts.length === 3 && typeof atob === 'function') {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { role?: string };
      if (payload?.role === 'service_role' || payload?.role === 'supabase_admin') {
        return true;
      }
    } catch {
      // Ignore non-JWT tokens (e.g. sb_publishable_...)
    }
  }

  return false;
}

function readBuildTimeSupabaseEnv(): ResolvedSupabaseConfig {
  const rawUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_SUPABASE_URL
      : '';
  const rawKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
      : '';

  return {
    url: String(rawUrl || '').trim(),
    publishableKey: String(rawKey || '').trim(),
  };
}

function readSupabaseEnv(): ResolvedSupabaseConfig {
  if (resolvedConfig) {
    return resolvedConfig;
  }
  return readBuildTimeSupabaseEnv();
}

function validateSupabaseCredentials(url: string, publishableKey: string): SupabaseEnvValidation {
  const missing: string[] = [];
  const errors: string[] = [];

  if (!url) {
    missing.push('VITE_SUPABASE_URL');
    errors.push(
      'Variável de ambiente obrigatória em falta: VITE_SUPABASE_URL (URL do projecto Supabase).'
    );
  } else {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('A variável VITE_SUPABASE_URL deve começar por https:// ou http://.');
      }
    } catch {
      errors.push('A variável VITE_SUPABASE_URL não contém um URL válido.');
    }
  }

  if (!publishableKey) {
    missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');
    errors.push(
      'Variável de ambiente obrigatória em falta: VITE_SUPABASE_PUBLISHABLE_KEY (chave pública/publishable do Supabase).'
    );
  } else if (isPrivateOrSecretKey(publishableKey)) {
    errors.push(
      'Chave privada do Supabase detectada no cliente. Utilize apenas a chave pública (publishable/anon).'
    );
  }

  return {
    isValid: errors.length === 0,
    url,
    publishableKey,
    missing,
    errors,
  };
}

export function validateSupabaseEnv(): SupabaseEnvValidation {
  const { url, publishableKey } = readSupabaseEnv();
  return validateSupabaseCredentials(url, publishableKey);
}

function initializeSingletonClient(url: string, publishableKey: string): SupabaseClient {
  if (supabaseClientInstance) {
    return supabaseClientInstance;
  }

  resolvedConfig = { url, publishableKey };
  supabaseClientInstance = createClient(url, publishableKey);
  supabase = supabaseClientInstance;
  isSupabaseConfigured = true;
  return supabaseClientInstance;
}

export let isSupabaseConfigured: boolean = false;
export let supabase: SupabaseClient | null = null;

// Inicialização síncrona quando as variáveis públicas já foram injectadas no bundle/Vite
const initialCheck = validateSupabaseCredentials(
  readBuildTimeSupabaseEnv().url,
  readBuildTimeSupabaseEnv().publishableKey
);

if (initialCheck.isValid) {
  initializeSingletonClient(initialCheck.url, initialCheck.publishableKey);
}

export async function ensureSupabaseClient(
  configEndpoint: string = SUPABASE_CONFIG_ENDPOINT
): Promise<SupabaseClient | null> {
  if (supabaseClientInstance) {
    return supabaseClientInstance;
  }

  if (pendingInitPromise) {
    return pendingInitPromise;
  }

  pendingInitPromise = (async () => {
    const syncCheck = validateSupabaseEnv();
    if (syncCheck.isValid) {
      return initializeSingletonClient(syncCheck.url, syncCheck.publishableKey);
    }

    if (typeof fetch !== 'function') {
      console.error(
        `[Supabase] Não foi possível inicializar o cliente automaticamente: ${syncCheck.errors.join(' ')}`
      );
      return null;
    }

    try {
      const response = await fetch(configEndpoint, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      });

      const payload = (await response.json().catch(() => null)) as {
        url?: unknown;
        publishableKey?: unknown;
        error?: unknown;
      } | null;

      if (!response.ok || !payload) {
        const message =
          typeof payload?.error === 'string'
            ? payload.error
            : `HTTP ${response.status} ao obter configuração pública do Supabase.`;
        console.error(`[Supabase] Falha na inicialização assíncrona do cliente: ${message}`);
        return null;
      }

      const url = typeof payload.url === 'string' ? payload.url.trim() : '';
      const publishableKey =
        typeof payload.publishableKey === 'string' ? payload.publishableKey.trim() : '';

      const runtimeCheck = validateSupabaseCredentials(url, publishableKey);
      if (!runtimeCheck.isValid) {
        console.error(
          `[Supabase] Configuração devolvida pelo endpoint inválida: ${runtimeCheck.errors.join(' ')}`
        );
        return null;
      }

      return initializeSingletonClient(runtimeCheck.url, runtimeCheck.publishableKey);
    } catch (err: any) {
      console.error(
        `[Supabase] Erro de rede ao obter configuração pública (${err?.message || 'desconhecido'}).`
      );
      return null;
    } finally {
      pendingInitPromise = null;
    }
  })();

  return pendingInitPromise;
}

export function getSupabaseClient(): SupabaseClient {
  if (supabaseClientInstance) {
    return supabaseClientInstance;
  }
  const check = validateSupabaseEnv();
  throw new Error(`[Supabase] Configuração inválida: ${check.errors.join(' ')}`);
}

export async function verifySupabaseConnection(): Promise<SupabaseConnectionCheckResult> {
  const client = await ensureSupabaseClient();
  const check = validateSupabaseEnv();

  if (!check.isValid || !client) {
    return {
      ok: false,
      configured: false,
      message: check.errors.join(' '),
    };
  }

  try {
    const { error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      return {
        ok: false,
        configured: true,
        message: `Erro ao inicializar sessão Supabase: ${sessionError.message}`,
      };
    }

    const endpoint = `${check.url.replace(/\/$/, '')}/rest/v1/`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: check.publishableKey,
        Authorization: `Bearer ${check.publishableKey}`,
      },
    });

    if (!response.ok && response.status !== 404) {
      return {
        ok: false,
        configured: true,
        status: response.status,
        message: `O projecto Supabase respondeu com estado HTTP ${response.status}.`,
      };
    }

    return {
      ok: true,
      configured: true,
      status: response.status,
      message: 'Ligação ao projecto Supabase verificada com sucesso (somente leitura).',
    };
  } catch (err: any) {
    return {
      ok: false,
      configured: true,
      message: err?.message || 'Não foi possível comunicar com o projecto Supabase.',
    };
  }
}
