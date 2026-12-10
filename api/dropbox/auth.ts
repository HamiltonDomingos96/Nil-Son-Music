import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyDropboxCors,
  buildDropboxAuthorizeUrl,
  createSignedOAuthState,
  getDropboxConfigStatus,
  requireAdminRequest,
  sendJson,
  setOAuthStateCookie,
} from '../_lib/dropbox.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const admin = requireAdminRequest(req, res);
  if (!admin) return;

  const config = getDropboxConfigStatus();
  if (!config.readyForAuthFlow) {
    const missingForAuth = config.missingEnvVars.filter((v) => v !== 'DROPBOX_REFRESH_TOKEN' && v !== 'SESSION_SECRET');
    sendJson(res, 500, {
      ok: false,
      error: 'Variáveis obrigatórias do Dropbox ainda não estão configuradas no servidor.',
      missingEnvVars: missingForAuth,
    });
    return;
  }

  try {
    const state = createSignedOAuthState(admin.name);
    setOAuthStateCookie(req, res, state);
    const authUrl = buildDropboxAuthorizeUrl(state);

    sendJson(res, 200, {
      ok: true,
      authUrl,
      expiresInSeconds: 600,
    });
  } catch (err: unknown) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Não foi possível iniciar o fluxo OAuth da Dropbox.',
    });
  }
}
