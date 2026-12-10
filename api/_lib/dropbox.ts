import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DROPBOX_AUTHORIZE_URL = 'https://www.dropbox.com/oauth2/authorize';
const DROPBOX_TOKEN_URL = 'https://api.dropboxapi.com/oauth2/token';
const DROPBOX_API_BASE = 'https://api.dropboxapi.com/2';
const DROPBOX_CONTENT_BASE = 'https://content.dropboxapi.com/2';
const OAUTH_STATE_COOKIE_NAME = 'nilson_dropbox_state';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const SUBMISSION_TOKEN_TTL_MS = 15 * 60 * 1000;

export const MAX_AUDIO_SIZE_BYTES = 40 * 1024 * 1024; // 40 MB
export const MIN_AUDIO_SIZE_BYTES = 1024; // 1 KB
export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DIRECT_UPLOAD_BYTES = 3_500_000; // < 4.5 MB Vercel limit

export const ALLOWED_AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.m4a',
  '.wav',
  '.aac',
  '.ogg',
  '.flac',
]);

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/aac',
  'audio/ogg',
  'audio/flac',
  'audio/x-flac',
]);

export const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_SUBMISSION_GENRES = new Set([
  'Rap',
  'Trap',
  'Kuduro',
  'Afro House',
  'Amapiano',
  'Kizomba',
  'Semba',
  'R&B',
  'Gospel',
  'Outros',
]);

interface CachedAccessToken {
  accessToken: string;
  expiresAtMs: number;
  refreshTokenDigest: string;
}

interface RateLimitBucket {
  timestamps: number[];
}

const globalState = globalThis as typeof globalThis & {
  __nilsonSessionSecretFallback?: string;
  __nilsonDropboxAccessTokenCache?: CachedAccessToken;
  __nilsonRateLimitStore?: Map<string, RateLimitBucket>;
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

export interface SubmissionTokenPayload {
  purpose: 'dropbox_submission';
  submissionId: string;
  trackId: string;
  folderPath: string;
  audioDropboxPath: string;
  coverDropboxPath: string | null;
  maxAudioBytes: number;
  maxCoverBytes: number;
  exp: number;
}

export interface DropboxSubmissionRecord {
  id: string;
  trackId: string;
  artistName: string;
  title: string;
  genre: string;
  producer: string;
  whatsapp: string;
  email: string;
  socialLink: string;
  description: string;
  authorized: boolean;
  durationSec: number;
  filesize: string;
  audioBytes: number;
  coverBytes: number;
  dropboxFolderPath: string;
  dropboxAudioPath: string;
  dropboxCoverPath: string | null;
  dropboxMetadataPath: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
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

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  const allowedOrigins = [
    'https://nilsonmusic.vercel.app',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    (process.env.APP_URL || '').trim(),
  ].filter(Boolean);

  if (allowedOrigins.includes(origin)) return true;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && (u.hostname.endsWith('.run.app') || u.hostname.endsWith('.vercel.app'))) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function applyDropboxCors(req: IncomingMessage, res: ServerResponse): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;

  if (origin && isAllowedOrigin(origin)) {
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

// =========================================================================
// APP FOLDER PATH SANITIZATION, FOLDERS, FILE VALIDATION & UPLOADS
// =========================================================================

export function sanitizeSlugSegment(input: string, fallback = 'item', maxLength = 60): string {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, maxLength);
  return cleaned || fallback;
}

export function extractSafeExtension(filename: string): string {
  const base = filename.trim().split(/[/\\]/).pop() || '';
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === base.length - 1) return '';
  return base.slice(dotIdx).toLowerCase();
}

export function sanitizeDropboxFilename(filename: string, allowedExts: Set<string>, defaultExt: string): string {
  const base = filename.trim().split(/[/\\]/).pop() || '';
  const ext = extractSafeExtension(base);
  const safeExt = allowedExts.has(ext) ? ext : defaultExt;
  const stemRaw = ext ? base.slice(0, -ext.length) : base;
  const safeStem = sanitizeSlugSegment(stemRaw, 'ficheiro', 64);
  return `${safeStem}${safeExt}`;
}

export function normalizeDropboxAppPath(rawPath: string, allowedRootPrefix?: string): string {
  const trimmed = rawPath.trim().replace(/\\/g, '/');
  if (!trimmed || trimmed.includes('\0')) {
    throw new Error('Caminho Dropbox inválido.');
  }
  const segments = trimmed.split('/').filter(Boolean);
  if (segments.length === 0) {
    throw new Error('Caminho Dropbox vazio.');
  }
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || /[\u0000-\u001f<>:"|?*]/.test(seg)) {
      throw new Error('Segmento de caminho Dropbox não permitido.');
    }
  }
  const normalized = `/${segments.join('/')}`;
  if (allowedRootPrefix) {
    const prefix = allowedRootPrefix.startsWith('/') ? allowedRootPrefix : `/${allowedRootPrefix}`;
    if (normalized !== prefix && !normalized.startsWith(`${prefix}/`)) {
      throw new Error('Caminho fora da pasta autorizada.');
    }
  }
  return normalized;
}

export function validateAudioFileInput(params: {
  filename: string;
  contentType?: string;
  sizeBytes: number;
}): { ok: true; ext: string; safeFilename: string } | { ok: false; error: string } {
  const ext = extractSafeExtension(params.filename);
  const mime = (params.contentType || '').trim().toLowerCase().split(';')[0];

  if (!ALLOWED_AUDIO_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'Formato de áudio inválido. Formatos permitidos: MP3, M4A, WAV, AAC, OGG ou FLAC.',
    };
  }
  if (mime && !mime.startsWith('audio/') && !ALLOWED_AUDIO_MIME_TYPES.has(mime)) {
    return { ok: false, error: 'Tipo MIME de áudio não permitido.' };
  }
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes < MIN_AUDIO_SIZE_BYTES) {
    return { ok: false, error: 'Ficheiro de áudio vazio ou demasiado pequeno.' };
  }
  if (params.sizeBytes > MAX_AUDIO_SIZE_BYTES) {
    return {
      ok: false,
      error: `O ficheiro de áudio excede o limite máximo de ${Math.round(MAX_AUDIO_SIZE_BYTES / (1024 * 1024))} MB.`,
    };
  }

  return {
    ok: true,
    ext,
    safeFilename: sanitizeDropboxFilename(params.filename, ALLOWED_AUDIO_EXTENSIONS, ext),
  };
}

export function validateCoverFileInput(params: {
  filename: string;
  contentType?: string;
  sizeBytes: number;
}): { ok: true; ext: string; safeFilename: string } | { ok: false; error: string } {
  const ext = extractSafeExtension(params.filename);
  const mime = (params.contentType || '').trim().toLowerCase().split(';')[0];

  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return { ok: false, error: 'Formato de capa inválido. Utilize JPG, PNG ou WEBP.' };
  }
  if (mime && !ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    return { ok: false, error: 'Tipo MIME de imagem não permitido. Utilize JPG, PNG ou WEBP.' };
  }
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0) {
    return { ok: false, error: 'Imagem de capa vazia ou inválida.' };
  }
  if (params.sizeBytes > MAX_COVER_SIZE_BYTES) {
    return {
      ok: false,
      error: `A imagem de capa excede o limite máximo de ${Math.round(MAX_COVER_SIZE_BYTES / (1024 * 1024))} MB.`,
    };
  }

  return {
    ok: true,
    ext,
    safeFilename: sanitizeDropboxFilename(params.filename, ALLOWED_IMAGE_EXTENSIONS, ext),
  };
}

export async function ensureDropboxFolder(folderPath: string): Promise<{ created: boolean; path: string }> {
  const safePath = normalizeDropboxAppPath(folderPath);
  const accessToken = await refreshDropboxAccessToken();

  const res = await fetch(`${DROPBOX_API_BASE}/files/create_folder_v2`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: safePath,
      autorename: false,
    }),
  });

  if (res.ok) {
    return { created: true, path: safePath };
  }

  const errBody = (await res.json().catch(() => null)) as { error_summary?: string } | null;
  const summary = errBody?.error_summary || '';
  if (res.status === 409 && summary.includes('conflict/folder')) {
    return { created: false, path: safePath };
  }

  throw new Error(
    summary
      ? `Não foi possível criar pasta na Dropbox (${summary}).`
      : `Erro ao criar pasta na Dropbox (HTTP ${res.status}).`
  );
}

export async function ensureSubmissionFolderStructure(params: {
  submissionId: string;
  artistName: string;
  title: string;
  includeCover: boolean;
  submittedAtIso?: string;
}): Promise<{
  monthFolder: string;
  submissionFolder: string;
  audioFolder: string;
  coverFolder: string | null;
}> {
  const datePart = (params.submittedAtIso || new Date().toISOString()).slice(0, 7);
  const safeMonth = /^\d{4}-\d{2}$/.test(datePart) ? datePart : new Date().toISOString().slice(0, 7);
  const folderSlug = `${sanitizeSlugSegment(params.artistName, 'artista', 28)}-${sanitizeSlugSegment(
    params.title,
    'musica',
    32
  )}-${sanitizeSlugSegment(params.submissionId, 'sub', 24)}`;

  const monthFolder = normalizeDropboxAppPath(`/submissoes/${safeMonth}`, '/submissoes');
  const submissionFolder = normalizeDropboxAppPath(`${monthFolder}/${folderSlug}`, '/submissoes');
  const audioFolder = normalizeDropboxAppPath(`${submissionFolder}/audio`, '/submissoes');
  const coverFolder = params.includeCover
    ? normalizeDropboxAppPath(`${submissionFolder}/capa`, '/submissoes')
    : null;

  await ensureDropboxFolder('/submissoes');
  await ensureDropboxFolder(monthFolder);
  await ensureDropboxFolder(submissionFolder);
  await ensureDropboxFolder(audioFolder);
  if (coverFolder) {
    await ensureDropboxFolder(coverFolder);
  }

  return {
    monthFolder,
    submissionFolder,
    audioFolder,
    coverFolder,
  };
}

export async function createTemporaryUploadLink(
  dropboxFilePath: string,
  durationSeconds = 900
): Promise<{ uploadUrl: string; path: string }> {
  const safePath = normalizeDropboxAppPath(dropboxFilePath);
  const accessToken = await refreshDropboxAccessToken();

  const res = await fetch(`${DROPBOX_API_BASE}/files/get_temporary_upload_link`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      commit_info: {
        path: safePath,
        mode: 'add',
        autorename: true,
        mute: true,
      },
      duration: Math.max(60, Math.min(14400, Math.round(durationSeconds))),
    }),
  });

  const data = (await res.json().catch(() => null)) as { link?: string; error_summary?: string } | null;
  if (!res.ok || !data?.link) {
    const detail = data?.error_summary || `HTTP ${res.status}`;
    throw new Error(`Falha ao gerar link temporário de upload Dropbox (${detail}).`);
  }

  return { uploadUrl: data.link, path: safePath };
}

export async function uploadSmallFileToDropbox(
  dropboxFilePath: string,
  content: Buffer | string,
  mode: 'add' | 'overwrite' = 'add'
): Promise<{ pathDisplay: string; size: number; rev?: string }> {
  const safePath = normalizeDropboxAppPath(dropboxFilePath);
  const buffer = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  if (buffer.byteLength > MAX_DIRECT_UPLOAD_BYTES) {
    throw new Error('Ficheiro excede o limite de upload direto pelo servidor.');
  }

  const accessToken = await refreshDropboxAccessToken();
  const res = await fetch(`${DROPBOX_CONTENT_BASE}/files/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': JSON.stringify({
        path: safePath,
        mode,
        autorename: mode === 'add',
        mute: true,
      }),
    },
    body: new Uint8Array(buffer),
  });

  const data = (await res.json().catch(() => null)) as
    | { path_display?: string; path_lower?: string; size?: number; rev?: string; error_summary?: string }
    | null;

  if (!res.ok) {
    const detail = data?.error_summary || `HTTP ${res.status}`;
    throw new Error(`Falha ao gravar ficheiro na Dropbox (${detail}).`);
  }

  return {
    pathDisplay: data?.path_display || data?.path_lower || safePath,
    size: typeof data?.size === 'number' ? data.size : buffer.byteLength,
    rev: data?.rev,
  };
}

export async function getDropboxFileMetadata(
  dropboxFilePath: string
): Promise<{ exists: boolean; size: number; pathDisplay: string }> {
  const safePath = normalizeDropboxAppPath(dropboxFilePath);
  const accessToken = await refreshDropboxAccessToken();

  const res = await fetch(`${DROPBOX_API_BASE}/files/get_metadata`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: safePath,
      include_deleted: false,
    }),
  });

  if (res.status === 409) {
    return { exists: false, size: 0, pathDisplay: safePath };
  }

  const data = (await res.json().catch(() => null)) as
    | { '.tag'?: string; size?: number; path_display?: string; error_summary?: string }
    | null;

  if (!res.ok) {
    const detail = data?.error_summary || `HTTP ${res.status}`;
    throw new Error(`Falha ao validar metadados na Dropbox (${detail}).`);
  }

  if (data?.['.tag'] !== 'file') {
    return { exists: false, size: 0, pathDisplay: safePath };
  }

  return {
    exists: true,
    size: typeof data.size === 'number' ? data.size : 0,
    pathDisplay: data.path_display || safePath,
  };
}

export async function downloadDropboxJsonFile<T = unknown>(dropboxFilePath: string): Promise<T | null> {
  const safePath = normalizeDropboxAppPath(dropboxFilePath);
  const accessToken = await refreshDropboxAccessToken();

  const res = await fetch(`${DROPBOX_CONTENT_BASE}/files/download`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Dropbox-API-Arg': JSON.stringify({ path: safePath }),
    },
  });

  if (res.status === 409) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Falha ao ler registo Dropbox (HTTP ${res.status}).`);
  }

  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function appendSubmissionToDropboxRegistry(record: DropboxSubmissionRecord): Promise<void> {
  const registryPath = '/submissoes/submissions-registry.json';
  await ensureDropboxFolder('/submissoes');
  const existing = await downloadDropboxJsonFile<DropboxSubmissionRecord[]>(registryPath).catch(() => null);
  const list = Array.isArray(existing) ? existing : [];
  const filtered = list.filter((item) => item && item.id !== record.id);
  filtered.unshift(record);
  await uploadSmallFileToDropbox(registryPath, JSON.stringify(filtered.slice(0, 500), null, 2), 'overwrite');
}

export function createSignedSubmissionToken(payload: Omit<SubmissionTokenPayload, 'purpose' | 'exp'>): string {
  const fullPayload: SubmissionTokenPayload = {
    purpose: 'dropbox_submission',
    ...payload,
    exp: Date.now() + SUBMISSION_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedSubmissionToken(token: string): SubmissionTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');

    if (!timingSafeEqualStrings(sig, expectedSig)) return null;

    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SubmissionTokenPayload;
    if (
      !parsed ||
      parsed.purpose !== 'dropbox_submission' ||
      typeof parsed.submissionId !== 'string' ||
      typeof parsed.trackId !== 'string' ||
      typeof parsed.audioDropboxPath !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd;
  if (first) {
    return first.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSeconds: number } {
  if (!globalState.__nilsonRateLimitStore) {
    globalState.__nilsonRateLimitStore = new Map<string, RateLimitBucket>();
  }
  const store = globalState.__nilsonRateLimitStore;
  const now = Date.now();
  const cutoff = now - params.windowMs;
  const bucket = store.get(params.key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= params.limit) {
    const oldest = bucket.timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + params.windowMs - now) / 1000));
    store.set(params.key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  store.set(params.key, bucket);

  if (store.size > 1000) {
    for (const [k, b] of store.entries()) {
      if (b.timestamps.every((ts) => ts <= cutoff)) {
        store.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function readJsonBody(
  req: IncomingMessage,
  maxBytes = 128 * 1024
): Promise<Record<string, unknown>> {
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed && typeof preParsed === 'object') {
    return preParsed as Record<string, unknown>;
  }
  if (typeof preParsed === 'string' && preParsed.trim()) {
    try {
      const parsed = JSON.parse(preParsed);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload demasiado grande.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });

    req.on('error', () => reject(new Error('Erro ao ler o corpo do pedido.')));
  });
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
