import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  applyDropboxCors,
  getDropboxConfigStatus,
  requireAdminRequest,
  sendJson,
  verifyDropboxConnection,
} from '../_lib/dropbox.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const admin = requireAdminRequest(req, res);
  if (!admin) return;

  const config = getDropboxConfigStatus();

  if (!config.configured) {
    sendJson(res, 200, {
      ok: true,
      configured: false,
      connected: false,
      readyForAuthFlow: config.readyForAuthFlow,
      missingEnvVars: config.missingEnvVars,
      checks: config.checks,
    });
    return;
  }

  const probe = await verifyDropboxConnection();
  sendJson(res, 200, {
    ok: probe.connected,
    configured: true,
    connected: probe.connected,
    readyForAuthFlow: config.readyForAuthFlow,
    missingEnvVars: config.missingEnvVars,
    checks: config.checks,
    dropbox: {
      appFolderAccessible: probe.appFolderAccessible,
      ...(probe.accountName ? { accountName: probe.accountName } : {}),
      ...(probe.rootType ? { rootType: probe.rootType } : {}),
    },
    ...(probe.error ? { error: probe.error } : {}),
  });
}
