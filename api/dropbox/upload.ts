import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_IMAGE_EXTENSIONS,
  MAX_DIRECT_UPLOAD_BYTES,
  applyDropboxCors,
  createTemporaryUploadLink,
  ensureDropboxFolder,
  getDropboxConfigStatus,
  normalizeDropboxAppPath,
  readJsonBody,
  requireAdminRequest,
  sanitizeDropboxFilename,
  sanitizeSlugSegment,
  sendJson,
  uploadSmallFileToDropbox,
  validateAudioFileInput,
  validateCoverFileInput,
} from '../_lib/dropbox.js';

const ALLOWED_ADMIN_FOLDERS = new Set(['catalogo', 'intros', 'submissoes', 'capas', 'geral']);

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  const admin = requireAdminRequest(req, res);
  if (!admin) return;

  const config = getDropboxConfigStatus();
  if (!config.configured) {
    sendJson(res, 503, {
      ok: false,
      error: 'Integração Dropbox ainda não está totalmente configurada no servidor.',
      missingEnvVars: config.missingEnvVars,
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req, 5 * 1024 * 1024);
  } catch {
    sendJson(res, 413, { ok: false, error: 'Payload excede o limite permitido pela função serverless.' });
    return;
  }

  const mode = String(body.mode || 'prepare-link').trim();
  const folderRaw = sanitizeSlugSegment(String(body.folder || 'geral'), 'geral', 32);
  const folderName = ALLOWED_ADMIN_FOLDERS.has(folderRaw) ? folderRaw : 'geral';
  const subfolderRaw = String(body.subfolder || '').trim();
  const safeSubfolder = subfolderRaw ? sanitizeSlugSegment(subfolderRaw, '', 48) : '';
  const filename = String(body.filename || '').trim();
  const contentType = String(body.contentType || '').trim();
  const fileKind = String(body.fileKind || 'audio').trim(); // 'audio' | 'cover' | 'json'

  if (!filename) {
    sendJson(res, 400, { ok: false, error: 'Nome de ficheiro obrigatório.' });
    return;
  }

  let safeFilename = '';
  if (fileKind === 'cover') {
    const sizeBytes = Number(body.sizeBytes || 0);
    const check = validateCoverFileInput({ filename, contentType, sizeBytes });
    if (check.ok === false) {
      sendJson(res, 400, { ok: false, error: check.error });
      return;
    }
    safeFilename = check.safeFilename;
  } else if (fileKind === 'json') {
    if (!filename.toLowerCase().endsWith('.json')) {
      sendJson(res, 400, { ok: false, error: 'Ficheiro JSON inválido.' });
      return;
    }
    safeFilename = sanitizeDropboxFilename(filename, new Set(['.json']), '.json');
  } else {
    const sizeBytes = Number(body.sizeBytes || 0);
    const check = validateAudioFileInput({ filename, contentType, sizeBytes });
    if (check.ok === false) {
      sendJson(res, 400, { ok: false, error: check.error });
      return;
    }
    safeFilename = check.safeFilename;
  }

  try {
    const baseFolder = normalizeDropboxAppPath(`/${folderName}`);
    await ensureDropboxFolder(baseFolder);

    let targetFolder = baseFolder;
    if (safeSubfolder) {
      targetFolder = normalizeDropboxAppPath(`${baseFolder}/${safeSubfolder}`, baseFolder);
      await ensureDropboxFolder(targetFolder);
    }

    const dropboxPath = normalizeDropboxAppPath(`${targetFolder}/${safeFilename}`, targetFolder);

    if (mode === 'upload-base64') {
      const contentBase64 = String(body.contentBase64 || '').trim();
      if (!contentBase64) {
        sendJson(res, 400, { ok: false, error: 'Conteúdo do ficheiro em falta.' });
        return;
      }
      const buf = Buffer.from(contentBase64, 'base64');
      if (buf.byteLength <= 0 || buf.byteLength > MAX_DIRECT_UPLOAD_BYTES) {
        sendJson(res, 413, {
          ok: false,
          error: 'Upload direto limitado a 3.5 MB. Utilize mode="prepare-link" para ficheiros maiores.',
        });
        return;
      }
      if (fileKind === 'cover' && !ALLOWED_IMAGE_EXTENSIONS.has(`.${safeFilename.split('.').pop() || ''}`)) {
        sendJson(res, 400, { ok: false, error: 'Extensão de imagem inválida.' });
        return;
      }
      if (fileKind === 'audio' && !ALLOWED_AUDIO_EXTENSIONS.has(`.${safeFilename.split('.').pop() || ''}`)) {
        sendJson(res, 400, { ok: false, error: 'Extensão de áudio inválida.' });
        return;
      }

      const uploaded = await uploadSmallFileToDropbox(dropboxPath, buf, 'add');
      sendJson(res, 200, {
        ok: true,
        mode: 'upload-base64',
        dropboxPath: uploaded.pathDisplay,
        size: uploaded.size,
      });
      return;
    }

    const temp = await createTemporaryUploadLink(dropboxPath, 900);
    sendJson(res, 200, {
      ok: true,
      mode: 'prepare-link',
      uploadUrl: temp.uploadUrl,
      dropboxPath: temp.path,
      expiresInSeconds: 900,
    });
  } catch (err: unknown) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Falha ao preparar upload Dropbox.',
    });
  }
}
