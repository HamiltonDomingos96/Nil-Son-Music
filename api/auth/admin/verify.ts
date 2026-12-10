import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyDropboxCors, requireAdminRequest, sendJson } from '../../_lib/dropbox.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const admin = requireAdminRequest(req, res);
  if (!admin) return;

  sendJson(res, 200, { ok: true, admin });
}
