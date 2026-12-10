import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyDropboxCors, sendJson, timingSafeEqualStrings } from '../../_lib/dropbox.js';
import { getEnvAdminPasscode, readJsonBody, signAdminBearerToken } from '../../_lib/adminAuth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 413, { ok: false, error: 'Corpo do pedido inválido.' });
    return;
  }

  const passcode = String(body.passcode || '').trim();
  if (!passcode) {
    sendJson(res, 400, { ok: false, error: 'Informe a palavra-passe administrativa.' });
    return;
  }

  const envCode = getEnvAdminPasscode();
  if (!envCode) {
    sendJson(res, 503, {
      ok: false,
      error: 'Variável privada ADMIN_PASSCODE ainda não configurada na Vercel.',
    });
    return;
  }

  if (timingSafeEqualStrings(passcode, envCode)) {
    const token = signAdminBearerToken('Administrador Nil-Son');
    sendJson(res, 200, { ok: true, token, name: 'Administrador Nil-Son' });
    return;
  }

  sendJson(res, 401, { ok: false, error: 'Palavra-passe administrativa incorreta.' });
}
