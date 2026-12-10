import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ALLOWED_SUBMISSION_GENRES,
  DropboxSubmissionRecord,
  MAX_AUDIO_SIZE_BYTES,
  MAX_COVER_SIZE_BYTES,
  appendSubmissionToDropboxRegistry,
  applyDropboxCors,
  checkRateLimit,
  createSignedSubmissionToken,
  createTemporaryUploadLink,
  downloadDropboxJsonFile,
  ensureSubmissionFolderStructure,
  getClientIp,
  getDropboxConfigStatus,
  getDropboxFileMetadata,
  isAllowedOrigin,
  normalizeDropboxAppPath,
  readJsonBody,
  requireAdminRequest,
  sendJson,
  uploadSmallFileToDropbox,
  validateAudioFileInput,
  validateCoverFileInput,
  verifySignedSubmissionToken,
} from '../_lib/dropbox.js';

function cleanText(value: unknown, maxLen: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function validateSubmissionOrigin(req: IncomingMessage): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  if (!origin) {
    // Allow non-browser server-to-server tests only when Host is localhost/127.0.0.1
    const hostHeader = req.headers.host;
    const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader || '').toLowerCase();
    return host.startsWith('localhost') || host.startsWith('127.0.0.1');
  }
  return isAllowedOrigin(origin);
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (applyDropboxCors(req, res)) return;

  if (req.method === 'GET') {
    const admin = requireAdminRequest(req, res);
    if (!admin) return;

    const config = getDropboxConfigStatus();
    if (!config.configured) {
      sendJson(res, 503, {
        ok: false,
        error: 'Dropbox ainda não configurado no servidor.',
        missingEnvVars: config.missingEnvVars,
      });
      return;
    }

    try {
      const records =
        (await downloadDropboxJsonFile<DropboxSubmissionRecord[]>('/submissoes/submissions-registry.json')) || [];
      sendJson(res, 200, { ok: true, submissions: records });
    } catch (err: unknown) {
      sendJson(res, 502, {
        ok: false,
        error: err instanceof Error ? err.message : 'Erro ao ler submissões na Dropbox.',
      });
    }
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
    return;
  }

  if (!validateSubmissionOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'Origem do pedido não autorizada para submissões.' });
    return;
  }

  const clientIp = getClientIp(req);
  const rl = checkRateLimit({
    key: `submission:${clientIp}`,
    limit: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSeconds));
    sendJson(res, 429, {
      ok: false,
      error: `Muitas submissões num curto período. Tente novamente dentro de ${rl.retryAfterSeconds}s.`,
    });
    return;
  }

  const config = getDropboxConfigStatus();
  if (!config.configured) {
    sendJson(res, 503, {
      ok: false,
      code: 'DROPBOX_NOT_CONFIGURED',
      error: 'Integração Dropbox ainda não configurada nas variáveis privadas do servidor.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req, 64 * 1024);
  } catch {
    sendJson(res, 413, { ok: false, error: 'Dados da submissão excedem o limite permitido.' });
    return;
  }

  const action = cleanText(body.action, 24);

  if (action === 'prepare') {
    const artistName = cleanText(body.artistName, 100);
    const title = cleanText(body.title, 120);
    const genreRaw = cleanText(body.genre || 'Afro House', 40);
    const genre = ALLOWED_SUBMISSION_GENRES.has(genreRaw) ? genreRaw : 'Outros';
    const whatsapp = cleanText(body.whatsapp, 40);
    const authorized = body.authorized === true || body.authorized === 'true';

    if (artistName.length < 2 || title.length < 2 || whatsapp.length < 6 || !authorized) {
      sendJson(res, 400, {
        ok: false,
        error: 'Preencha Nome Artístico, Título da Música, WhatsApp válido e confirme a autorização.',
      });
      return;
    }

    const audioMeta = (body.audio && typeof body.audio === 'object' ? body.audio : null) as Record<
      string,
      unknown
    > | null;
    if (!audioMeta) {
      sendJson(res, 400, { ok: false, error: 'Metadados do ficheiro de áudio obrigatórios.' });
      return;
    }

    const audioCheck = validateAudioFileInput({
      filename: String(audioMeta.filename || ''),
      contentType: String(audioMeta.contentType || ''),
      sizeBytes: Number(audioMeta.sizeBytes || 0),
    });
    if (audioCheck.ok === false) {
      sendJson(res, 400, { ok: false, error: audioCheck.error });
      return;
    }

    const coverMeta = (body.cover && typeof body.cover === 'object' ? body.cover : null) as Record<
      string,
      unknown
    > | null;
    let safeCoverFilename: string | null = null;
    if (coverMeta) {
      const coverCheck = validateCoverFileInput({
        filename: String(coverMeta.filename || ''),
        contentType: String(coverMeta.contentType || ''),
        sizeBytes: Number(coverMeta.sizeBytes || 0),
      });
      if (coverCheck.ok === false) {
        sendJson(res, 400, { ok: false, error: coverCheck.error });
        return;
      }
      safeCoverFilename = coverCheck.safeFilename;
    }

    const suffix = `${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const submissionId = `sub_${suffix}`;
    const trackId = `trk_${suffix}`;
    const submittedAtIso = new Date().toISOString();

    try {
      const folders = await ensureSubmissionFolderStructure({
        submissionId,
        artistName,
        title,
        includeCover: Boolean(safeCoverFilename),
        submittedAtIso,
      });

      const audioDropboxPath = normalizeDropboxAppPath(
        `${folders.audioFolder}/${trackId}_${audioCheck.safeFilename}`,
        folders.submissionFolder
      );
      const audioLink = await createTemporaryUploadLink(audioDropboxPath, 900);

      let coverDropboxPath: string | null = null;
      let coverUploadUrl: string | null = null;
      if (safeCoverFilename && folders.coverFolder) {
        coverDropboxPath = normalizeDropboxAppPath(
          `${folders.coverFolder}/${trackId}_${safeCoverFilename}`,
          folders.submissionFolder
        );
        const coverLink = await createTemporaryUploadLink(coverDropboxPath, 900);
        coverUploadUrl = coverLink.uploadUrl;
      }

      const submissionToken = createSignedSubmissionToken({
        submissionId,
        trackId,
        folderPath: folders.submissionFolder,
        audioDropboxPath: audioLink.path,
        coverDropboxPath,
        maxAudioBytes: MAX_AUDIO_SIZE_BYTES,
        maxCoverBytes: MAX_COVER_SIZE_BYTES,
      });

      sendJson(res, 200, {
        ok: true,
        submissionId,
        trackId,
        submissionToken,
        audioUploadUrl: audioLink.uploadUrl,
        audioDropboxPath: audioLink.path,
        coverUploadUrl,
        coverDropboxPath,
      });
    } catch (err: unknown) {
      sendJson(res, 502, {
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao preparar pastas e links de envio na Dropbox.',
      });
    }
    return;
  }

  if (action === 'complete') {
    const submissionToken = String(body.submissionToken || '').trim();
    const tokenData = verifySignedSubmissionToken(submissionToken);
    if (!tokenData) {
      sendJson(res, 403, { ok: false, error: 'Token de submissão inválido ou expirado.' });
      return;
    }

    const artistName = cleanText(body.artistName, 100);
    const title = cleanText(body.title, 120);
    const genreRaw = cleanText(body.genre || 'Afro House', 40);
    const genre = ALLOWED_SUBMISSION_GENRES.has(genreRaw) ? genreRaw : 'Outros';
    const producer = cleanText(body.producer, 100);
    const whatsapp = cleanText(body.whatsapp, 40);
    const email = cleanText(body.email, 120);
    const socialLink = cleanText(body.socialLink, 240);
    const description = cleanText(body.description, 1500);
    const authorized = body.authorized === true || body.authorized === 'true';
    const durationSec = Math.max(0, Math.min(3600, Math.round(Number(body.durationSec || 180))));

    if (artistName.length < 2 || title.length < 2 || whatsapp.length < 6 || !authorized) {
      sendJson(res, 400, { ok: false, error: 'Dados obrigatórios da submissão inválidos.' });
      return;
    }

    try {
      const audioMeta = await getDropboxFileMetadata(tokenData.audioDropboxPath);
      if (!audioMeta.exists || audioMeta.size <= 0 || audioMeta.size > tokenData.maxAudioBytes) {
        sendJson(res, 400, {
          ok: false,
          error: 'O ficheiro de áudio não foi encontrado ou excede o limite permitido na Dropbox.',
        });
        return;
      }

      let coverSize = 0;
      let confirmedCoverPath: string | null = null;
      if (tokenData.coverDropboxPath) {
        const coverMeta = await getDropboxFileMetadata(tokenData.coverDropboxPath);
        if (!coverMeta.exists || coverMeta.size <= 0 || coverMeta.size > tokenData.maxCoverBytes) {
          sendJson(res, 400, {
            ok: false,
            error: 'A imagem de capa não foi encontrada ou excede o limite permitido na Dropbox.',
          });
          return;
        }
        coverSize = coverMeta.size;
        confirmedCoverPath = coverMeta.pathDisplay;
      }

      const metadataPath = normalizeDropboxAppPath(
        `${tokenData.folderPath}/metadata.json`,
        tokenData.folderPath
      );

      const record: DropboxSubmissionRecord = {
        id: tokenData.submissionId,
        trackId: tokenData.trackId,
        artistName,
        title,
        genre,
        producer,
        whatsapp,
        email,
        socialLink,
        description,
        authorized: true,
        durationSec,
        filesize: `${(audioMeta.size / (1024 * 1024)).toFixed(1)} MB`,
        audioBytes: audioMeta.size,
        coverBytes: coverSize,
        dropboxFolderPath: tokenData.folderPath,
        dropboxAudioPath: audioMeta.pathDisplay,
        dropboxCoverPath: confirmedCoverPath,
        dropboxMetadataPath: metadataPath,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      };

      await uploadSmallFileToDropbox(metadataPath, JSON.stringify(record, null, 2), 'overwrite');
      await appendSubmissionToDropboxRegistry(record);

      sendJson(res, 200, {
        ok: true,
        submission: record,
      });
    } catch (err: unknown) {
      sendJson(res, 502, {
        ok: false,
        error: err instanceof Error ? err.message : 'Não foi possível registar a submissão na Dropbox.',
      });
    }
    return;
  }

  sendJson(res, 400, { ok: false, error: 'Ação de submissão inválida. Utilize "prepare" ou "complete".' });
}
