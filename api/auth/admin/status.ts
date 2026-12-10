import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyDropboxCors, sendJson } from '../../_lib/dropbox.js';
import { getEnvAdminPasscode } from '../../_lib/adminAuth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const envConfigured = getEnvAdminPasscode().length > 0;
  sendJson(res, 200, {
    configuredViaEnv: envConfigured,
    needsSetup: false,
  });
}
