import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DROPBOX_AUTHORIZE_URL = 'https://www.dropbox.com/oauth2/authorize';
const DROPBOX_TOKEN_URL = 'https://api.dropboxapi.com/oauth2/token';
const DROPBOX_API_BASE = 'https://api.dropboxapi.com/2';
const OAUTH_STATE_COOKIE_NAME = 'nilson_dropbox_state';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

interface CachedAccessToken {
  accessToken: string;
  expiresAtMs: number;
  refreshTokenDigest: string;
}

const globalState = globalThis as typeof globalThis & {
  __nilsonSessionSecretFallback?: string;
  __nilsonDropboxAccessTokenCache?: CachedAccessToken;
};

export interface AdminTokenPayload {
  sub: string;
  name: string;
  exp: number;
}

export interface DropboxConfigChecks {
  appKey: boolean;
  appSecret: boolean;
  redirectUri: boolean;
  refreshToken: boolean;
  sessionSecret: boolean;
}

export interface DropboxConfigStatus {
  configured: boolean;
  readyForAuthFlow: boolean;
  missingEnvVars: string[];
  checks: DropboxConfigChecks;
}

export interface DropboxConnectionResult {
  connected: boolean;
  appFolderAccessible: boolean;
  accountName?: string;
  rootType?: string;
  error?: string;
}

export function getSessionSecret(): string {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length > 0) {
    return envSecret;
  }
  if (!globalState.__nilsonSessionSecretFallback) {
    globalState.__nilsonSessionSecretFallback = crypto.randomBytes(32).toString('hex');
  }
  return globalState.__nilsonSessionSecretFallback;
}

export function getDropboxEnv(): {
  appKey: string;
  appSecret: string;
  redirectUri: string;
  refreshToken: string;
  sessionSecretConfigured: boolean;
} {
  return {
    appKey: (process.env.DROPBOX_APP_KEY || '').trim(),
    appSecret: (process.env.DROPBOX_APP_SECRET || '').trim(),
    redirectUri: (process.env.DROPBOX_REDIRECT_URI || '').trim(),
    refreshToken: (process.env.DROPBOX_REFRESH_TOKEN || '').trim(),
    sessionSecretConfigured: (process.env.SESSION_SECRET || '').trim().length > 0,
  };
}

export function getDropboxConfigStatus(): DropboxConfigStatus {
  const env = getDropboxEnv();
  const checks: DropboxConfigChecks = {
    appKey: env.appKey.length > 0,
    appSecret: env.appSecret.length > 0,
    redirectUri: env.redirectUri.length > 0,
    refreshToken: env.refreshToken.length > 0,
    sessionSecret: env.sessionSecretConfigured,
  };

  const missingEnvVars: string[] = [];
  if (!checks.appKey) missingEnvVars.push('DROPBOX_APP_KEY');
  if (!checks.appSecret) missingEnvVars.push('DROPBOX_APP_SECRET');
  if (!checks.redirectUri) missingEnvVars.push('DROPBOX_REDIRECT_URI');
  if (!checks.refreshToken) missingEnvVars.push('DROPBOX_REFRESH_TOKEN');
  if (!checks.sessionSecret) missingEnvVars.push('SESSION_SECRET');

  return {
    configured: checks.appKey && checks.appSecret && checks.refreshToken,
    readyForAuthFlow: checks.appKey && checks.appSecret && checks.redirectUri,
    missingEnvVars,
    checks,
  };
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminBearerToken(token: string): AdminTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    if (!payload || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payload)
      .digest('base64url');

    if (!timingSafeEqualStrings(sig, expectedSig)) return null;

    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.sub !== 'admin' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;

    return {
      sub: parsed.sub,
      name: typeof parsed.name === 'string' ? parsed.name : 'Administrador Nil-Son',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function applyDropboxCors(req: IncomingMessage, res: ServerResponse): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const allowedOrigins = [
    'https://nilsonmusic.vercel.app',
    'http://localhost:3000',
    (process.env.APP_URL || '').trim(),
  ].filter(Boolean);

  if (
    origin &&
    (allowedOrigins.includes(origin) || origin.endsWith('.run.app') || origin.endsWith('.vercel.app'))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export function requireAdminRequest(req: IncomingMessage, res: ServerResponse): AdminTokenPayload | null {
  const authHeaderRaw = req.headers.authorization;
  const authHeader = Array.isArray(authHeaderRaw) ? authHeaderRaw[0] || '' : authHeaderRaw || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    sendJson(res, 401, { ok: false, error: 'Autenticação administrativa necessária.' });
    return null;
  }

  const verified = verifyAdminBearerToken(token);
  if (!verified) {
    sendJson(res, 401, { ok: false, error: 'Sessão administrativa expirada ou inválida.' });
    return null;
  }

  return verified;
}

export function createSignedOAuthState(adminName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      purpose: 'dropbox_oauth',
      nonce: crypto.randomBytes(24).toString('hex'),
      adminName,
      iat: Date.now(),
      exp: Date.now() + OAUTH_STATE_TTL_MS,
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

export function verifySignedOAuthState(
  state: string
): { purpose: string; nonce: string; adminName: string; exp: number } | null {
  try {
    const parts = state.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    if (!payload || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payload)
      .digest('base64url');

    if (!timingSafeEqualStrings(sig, expectedSig)) return null;

    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      !parsed ||
      parsed.purpose !== 'dropbox_oauth' ||
      typeof parsed.nonce !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;

    return {
      purpose: parsed.purpose,
      nonce: parsed.nonce,
      adminName: typeof parsed.adminName === 'string' ? parsed.adminName : 'Administrador Nil-Son',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function parseCookies(req: IncomingMessage): Record<string, string> {
  const headerRaw = req.headers.cookie;
  const header = Array.isArray(headerRaw) ? headerRaw.join('; ') : headerRaw || '';
  const result: Record<string, string> = {};
  if (!header) return result;

  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function getOAuthStateCookie(req: IncomingMessage): string {
  const cookies = parseCookies(req);
  return (cookies[OAUTH_STATE_COOKIE_NAME] || '').trim();
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
  if (proto && proto.toLowerCase().includes('https')) return true;
  if ((req.socket as { encrypted?: boolean } | undefined)?.encrypted) return true;
  const appUrl = (process.env.APP_URL || '').trim();
  const hostHeader = req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader || '';
  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1') && appUrl.startsWith('https://')) {
    return true;
  }
  return false;
}

export function setOAuthStateCookie(req: IncomingMessage, res: ServerResponse, state: string): void {
  const secure = isHttpsRequest(req);
  const attributes = [
    `${OAUTH_STATE_COOKIE_NAME}=${encodeURIComponent(state)}`,
    'Path=/api/dropbox',
    `Max-Age=${Math.floor(OAUTH_STATE_TTL_MS / 1000)}`,
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ];
  res.setHeader('Set-Cookie', attributes.join('; '));
}

export function clearOAuthStateCookie(req: IncomingMessage, res: ServerResponse): void {
  const secure = isHttpsRequest(req);
  const attributes = [
    `${OAUTH_STATE_COOKIE_NAME}=`,
    'Path=/api/dropbox',
    'Max-Age=0',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ];
  res.setHeader('Set-Cookie', attributes.join('; '));
}

export function validateRedirectUri(uri: string): string | null {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function buildDropboxAuthorizeUrl(state: string): string {
  const { appKey, redirectUri } = getDropboxEnv();
  if (!appKey) {
    throw new Error('Variável DROPBOX_APP_KEY não configurada no servidor.');
  }
  const validRedirect = validateRedirectUri(redirectUri);
  if (!validRedirect) {
    throw new Error('Variável DROPBOX_REDIRECT_URI ausente ou inválida.');
  }

  const params = new URLSearchParams({
    client_id: appKey,
    redirect_uri: validRedirect,
    response_type: 'code',
    token_access_type: 'offline',
    force_reapprove: 'true',
    state,
  });

  return `${DROPBOX_AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeCodeForDropboxTokens(code: string): Promise<{
  refreshToken: string | null;
  expiresIn: number;
  scope: string;
  tokenType: string;
}> {
  const { appKey, appSecret, redirectUri } = getDropboxEnv();
  if (!appKey || !appSecret) {
    throw new Error('Credenciais DROPBOX_APP_KEY / DROPBOX_APP_SECRET não configuradas.');
  }
  const validRedirect = validateRedirectUri(redirectUri);
  if (!validRedirect) {
    throw new Error('Variável DROPBOX_REDIRECT_URI ausente ou inválida.');
  }

  const body = new URLSearchParams({
    code,
    grant_type: 'authorization_code',
    client_id: appKey,
    client_secret: appSecret,
    redirect_uri: validRedirect,
  });

  const response = await fetch(DROPBOX_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = (await response.json().catch(() => null)) as
    | {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
        token_type?: string;
        error?: string;
        error_description?: string;
      }
    | null;

  if (!response.ok || !data?.access_token) {
    const errMsg = data?.error_description || data?.error || `HTTP ${response.status}`;
    throw new Error(`Falha ao trocar código de autorização Dropbox: ${errMsg}`);
  }

  return {
    refreshToken: typeof data.refresh_token === 'string' && data.refresh_token.length > 0 ? data.refresh_token : null,
    expiresIn: typeof data.expires_in === 'number' ? data.expires_in : 14400,
    scope: typeof data.scope === 'string' ? data.scope : '',
    tokenType: typeof data.token_type === 'string' ? data.token_type : 'bearer',
  };
}

export async function refreshDropboxAccessToken(): Promise<string> {
  const { appKey, appSecret, refreshToken } = getDropboxEnv();
  if (!appKey || !appSecret || !refreshToken) {
    throw new Error('Configuração Dropbox incompleta no servidor.');
  }

  const refreshTokenDigest = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const cached = globalState.__nilsonDropboxAccessTokenCache;
  if (
    cached &&
    cached.refreshTokenDigest === refreshTokenDigest &&
    Date.now() < cached.expiresAtMs - 60_000
  ) {
    return cached.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: appKey,
    client_secret: appSecret,
  });

  const response = await fetch(DROPBOX_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = (await response.json().catch(() => null)) as
    | {
        access_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      }
    | null;

  if (!response.ok || !data?.access_token) {
    globalState.__nilsonDropboxAccessTokenCache = undefined;
    const errCode = data?.error || `HTTP ${response.status}`;
    throw new Error(`Falha ao renovar token Dropbox (${errCode}).`);
  }

  const expiresInMs = (typeof data.expires_in === 'number' ? data.expires_in : 14400) * 1000;
  globalState.__nilsonDropboxAccessTokenCache = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + expiresInMs,
    refreshTokenDigest,
  };

  return data.access_token;
}

export async function verifyDropboxConnection(): Promise<DropboxConnectionResult> {
  let accessToken: string;
  try {
    accessToken = await refreshDropboxAccessToken();
  } catch (err: unknown) {
    return {
      connected: false,
      appFolderAccessible: false,
      error: err instanceof Error ? err.message : 'Erro ao renovar token Dropbox.',
    };
  }

  try {
    const folderRes = await fetch(`${DROPBOX_API_BASE}/files/list_folder`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: '', limit: 1 }),
    });

    if (!folderRes.ok) {
      const errData = (await folderRes.json().catch(() => null)) as { error_summary?: string } | null;
      return {
        connected: false,
        appFolderAccessible: false,
        error: errData?.error_summary
          ? `Acesso ao App Folder recusado (${errData.error_summary}).`
          : `Falha ao verificar App Folder (HTTP ${folderRes.status}).`,
      };
    }
  } catch {
    return {
      connected: false,
      appFolderAccessible: false,
      error: 'Não foi possível contactar a API da Dropbox.',
    };
  }

  let accountName: string | undefined;
  let rootType: string | undefined;

  try {
    const accountRes = await fetch(`${DROPBOX_API_BASE}/users/get_current_account`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (accountRes.ok) {
      const acc = (await accountRes.json().catch(() => null)) as
        | {
            name?: { display_name?: string };
            root_info?: { '.tag'?: string };
          }
        | null;
      accountName = acc?.name?.display_name;
      rootType = acc?.root_info?.['.tag'];
    }
  } catch {
    // Optional metadata probe when account_info.read scope is enabled
  }

  return {
    connected: true,
    appFolderAccessible: true,
    ...(accountName ? { accountName } : {}),
    ...(rootType ? { rootType } : {}),
  };
}

export function getRequestSearchParams(req: IncomingMessage): URLSearchParams {
  const rawUrl = (req as IncomingMessage & { originalUrl?: string }).originalUrl || req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');
  return parsed.searchParams;
}

export function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

export function sendHtml(res: ServerResponse, statusCode: number, html: string): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"
  );
  res.end(html);
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
