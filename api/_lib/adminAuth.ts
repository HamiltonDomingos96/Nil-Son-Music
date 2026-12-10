import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { getSessionSecret } from './dropbox.js';

const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

export function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

export function signAdminBearerToken(adminName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      name: adminName,
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

export async function readJsonBody(
  req: IncomingMessage,
  maxBytes = 64 * 1024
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
