import type { IncomingMessage, ServerResponse } from 'node:http';

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;

  const allowedOrigins = [
    'https://nilsonmusic.vercel.app',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    (process.env.APP_URL || '').trim(),
  ].filter(Boolean);

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.run.app') || parsed.hostname.endsWith('.vercel.app'))
    );
  } catch {
    return false;
  }
}

function setNoStoreHeaders(res: ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function sendJsonResponse(res: ServerResponse, statusCode: number, body: unknown): void {
  setNoStoreHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function isPrivateOrSecretSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('sb_secret_')) {
    return true;
  }

  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const payloadRaw = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadRaw) as { role?: string };
      if (payload?.role === 'service_role' || payload?.role === 'supabase_admin') {
        return true;
      }
    } catch {
      // Non-JWT keys (e.g. sb_publishable_...) are allowed
    }
  }

  return false;
}

export function resolvePublicSupabaseConfig():
  | { ok: true; url: string; publishableKey: string }
  | { ok: false; statusCode: number; error: string; missing?: string[] } {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const publishableKey = (
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  const missing: string[] = [];
  if (!url) missing.push('SUPABASE_URL');
  if (!publishableKey) missing.push('SUPABASE_PUBLISHABLE_KEY');

  if (missing.length > 0) {
    return {
      ok: false,
      statusCode: 503,
      error: 'Configuração pública do Supabase incompleta no servidor.',
      missing,
    };
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return {
        ok: false,
        statusCode: 500,
        error: 'URL público do Supabase inválido no servidor.',
      };
    }
  } catch {
    return {
      ok: false,
      statusCode: 500,
      error: 'URL público do Supabase inválido no servidor.',
    };
  }

  if (/\s/.test(publishableKey) || publishableKey.length < 20) {
    return {
      ok: false,
      statusCode: 500,
      error: 'Chave pública do Supabase em formato inválido.',
    };
  }

  if (isPrivateOrSecretSupabaseKey(publishableKey)) {
    return {
      ok: false,
      statusCode: 500,
      error: 'Configuração inválida: chave privada não pode ser exposta ao navegador.',
    };
  }

  return {
    ok: true,
    url,
    publishableKey,
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;

  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }

  if (req.method === 'OPTIONS') {
    setNoStoreHeaders(res);
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJsonResponse(res, 405, { error: 'Método não permitido.' });
    return;
  }

  const resolved = resolvePublicSupabaseConfig();
  if ('error' in resolved) {
    sendJsonResponse(res, resolved.statusCode, {
      error: resolved.error,
      ...(resolved.missing ? { missing: resolved.missing } : {}),
    });
    return;
  }

  sendJsonResponse(res, 200, {
    url: resolved.url,
    publishableKey: resolved.publishableKey,
  });
}
