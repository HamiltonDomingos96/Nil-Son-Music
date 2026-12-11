import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  STORAGE_ROOT,
  INTRO_PATH,
  INTRO_META_FILE,
  ORIGINALS_DIR,
  SIGNED_DIR,
  SUBMISSIONS_DIR,
  ensureStorageDirs,
  getIntroStatus,
  fetchOfficialIntroFromDropbox,
  readAllJobs,
  processTrackSignature,
  probeAudio,
  sanitizeId,
} from './server/audioSignature.ts';
import { getSessionSecret } from './api/_lib/dropbox.js';
import dropboxAuthHandler from './api/dropbox/auth.js';
import dropboxCallbackHandler from './api/dropbox/callback.js';
import dropboxStatusHandler from './api/dropbox/status.js';
import dropboxUploadHandler from './api/dropbox/upload.js';
import dropboxSubmissionsHandler from './api/submissions/dropbox.js';
import supabaseConfigHandler from './api/config/supabase.js';

ensureStorageDirs();

const PORT = Number(process.env.PORT || 3000);
const ADMIN_AUTH_FILE = path.join(STORAGE_ROOT, 'admin-auth.json');
const SUBMISSIONS_JSON = path.join(STORAGE_ROOT, 'submissions.json');
const USERS_JSON = path.join(STORAGE_ROOT, 'users.json');
const ARTISTS_JSON = path.join(STORAGE_ROOT, 'artists.json');
const BOOKINGS_JSON = path.join(STORAGE_ROOT, 'booking-requests.json');
const FEATS_JSON = path.join(STORAGE_ROOT, 'feat-proposals.json');
const NOTIFICATIONS_JSON = path.join(STORAGE_ROOT, 'notifications.json');
const REPORTS_JSON = path.join(STORAGE_ROOT, 'reports.json');
const MEDIA_DIR = path.join(STORAGE_ROOT, 'media');
const SESSION_SECRET = getSessionSecret();

if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

const app = express();
app.use(express.json({ limit: '5mb' }));

// Allowed origins for optional external worker calls without wildcard auth leaks
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    'https://nilsonmusic.vercel.app',
    'http://localhost:3000',
    process.env.APP_URL || '',
  ].filter(Boolean);

  if (origin && (allowedOrigins.includes(origin) || origin.endsWith('.run.app') || origin.endsWith('.vercel.app'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// --- Server-Side Admin Auth (scrypt + HMAC Bearer Token) ---
interface StoredAdminAuth {
  salt: string;
  hash: string;
  createdAt: string;
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function readStoredAdminAuth(): StoredAdminAuth | null {
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8'));
    if (data?.salt && data?.hash) return data;
    return null;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function signAdminToken(adminName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      name: adminName,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): { sub: string; name: string; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!parsed?.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  const verified = verifyAdminToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sessão administrativa expirada ou inválida.' });
    return;
  }
  (req as any).admin = verified;
  next();
}

// --- Multer Upload Configurations ---
const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.mp4']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const uploadAudio = multer({
  dest: path.join(STORAGE_ROOT, 'tmp'),
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype.startsWith('audio/') || ALLOWED_AUDIO_EXTS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de áudio inválido. Utilize MP3, M4A, WAV ou OGG.'));
    }
  },
});

const uploadImage = multer({
  dest: path.join(STORAGE_ROOT, 'tmp'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (
      (file.mimetype === 'image/jpeg' ||
        file.mimetype === 'image/png' ||
        file.mimetype === 'image/webp') &&
      ALLOWED_IMAGE_EXTS.has(ext)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Formato de imagem inválido. Utilize JPG, PNG ou WEBP.'));
    }
  },
});

// --- API Routes ---

app.get('/api/health', async (_req: Request, res: Response) => {
  const intro = await getIntroStatus();
  res.json({
    ok: true,
    service: 'nilson-music-audio-engine',
    ffmpeg: true,
    introAvailable: intro.available,
  });
});

app.all('/api/config/supabase', (req: Request, res: Response) => {
  void supabaseConfigHandler(req, res);
});

app.get('/api/auth/admin/status', (_req: Request, res: Response) => {
  const envConfigured = getEnvAdminPasscode().length > 0;
  const stored = readStoredAdminAuth();
  res.json({
    configuredViaEnv: envConfigured,
    needsSetup: !envConfigured && !stored,
  });
});

app.post('/api/auth/admin/setup', async (req: Request, res: Response) => {
  if (getEnvAdminPasscode().length > 0 || readStoredAdminAuth()) {
    res.status(403).json({ error: 'A palavra-passe administrativa já foi configurada.' });
    return;
  }
  const passcode = String(req.body?.passcode || '').trim();
  if (passcode.length < 6) {
    res.status(400).json({ error: 'Defina uma palavra-passe com pelo menos 6 caracteres.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasscode(passcode, salt);
  await fsp.writeFile(
    ADMIN_AUTH_FILE,
    JSON.stringify({ salt, hash, createdAt: new Date().toISOString() }, null, 2),
    { flag: 'wx' }
  );
  const token = signAdminToken('Administrador Nil-Son');
  res.json({ ok: true, token, name: 'Administrador Nil-Son' });
});

app.post('/api/auth/admin/login', (req: Request, res: Response) => {
  const passcode = String(req.body?.passcode || '').trim();
  if (!passcode) {
    res.status(400).json({ error: 'Informe a palavra-passe administrativa.' });
    return;
  }

  const envCode = getEnvAdminPasscode();
  if (envCode.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envCode);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const token = signAdminToken('Administrador Nil-Son');
      res.json({ ok: true, token, name: 'Administrador Nil-Son' });
      return;
    }
    res.status(401).json({ error: 'Palavra-passe administrativa incorreta.' });
    return;
  }

  const stored = readStoredAdminAuth();
  if (!stored) {
    res.status(409).json({ error: 'Administrador ainda não configurado.', needsSetup: true });
    return;
  }

  const attemptHash = hashPasscode(passcode, stored.salt);
  const h1 = Buffer.from(attemptHash, 'hex');
  const h2 = Buffer.from(stored.hash, 'hex');
  if (h1.length === h2.length && crypto.timingSafeEqual(h1, h2)) {
    const token = signAdminToken('Administrador Nil-Son');
    res.json({ ok: true, token, name: 'Administrador Nil-Son' });
    return;
  }

  res.status(401).json({ error: 'Palavra-passe administrativa incorreta.' });
});

app.get('/api/auth/admin/verify', requireAdmin, (req: Request, res: Response) => {
  res.json({ ok: true, admin: (req as any).admin });
});

// --- Dropbox OAuth 2.0 & Submissions Automation (Shared with Vercel Serverless Functions) ---
app.all('/api/dropbox/auth', (req: Request, res: Response) => {
  void dropboxAuthHandler(req, res);
});
app.all('/api/dropbox/callback', (req: Request, res: Response) => {
  void dropboxCallbackHandler(req, res);
});
app.all('/api/dropbox/status', (req: Request, res: Response) => {
  void dropboxStatusHandler(req, res);
});
app.all('/api/dropbox/upload', (req: Request, res: Response) => {
  void dropboxUploadHandler(req, res);
});
app.all('/api/submissions/dropbox', (req: Request, res: Response) => {
  void dropboxSubmissionsHandler(req, res);
});

// --- Official Intro Management ---
app.get('/api/audio/intro/status', async (_req: Request, res: Response) => {
  const status = await getIntroStatus();
  res.json(status);
});

app.get('/api/audio/intro/file', (_req: Request, res: Response) => {
  if (!fs.existsSync(INTRO_PATH)) {
    res.status(404).json({ error: 'Intro oficial não encontrado.' });
    return;
  }
  res.setHeader('Content-Type', 'audio/mp4');
  res.sendFile(INTRO_PATH);
});

app.post('/api/audio/intro', requireAdmin, uploadAudio.single('intro'), async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Envie um ficheiro de áudio M4A/MP3 válido.' });
    return;
  }
  try {
    await probeAudio(file.path);
    await fsp.rename(file.path, INTRO_PATH);
    await fsp.writeFile(
      INTRO_META_FILE,
      JSON.stringify({ source: 'manual_upload', updatedAt: new Date().toISOString() }, null, 2)
    );
    const status = await getIntroStatus();
    res.json({ ok: true, status });
  } catch (err: any) {
    await fsp.unlink(file.path).catch(() => {});
    res.status(400).json({ error: err?.message || 'Ficheiro de intro inválido.' });
  }
});

app.post('/api/audio/intro/fetch-dropbox', requireAdmin, async (_req: Request, res: Response) => {
  const result = await fetchOfficialIntroFromDropbox();
  if (!result.ok) {
    res.status(502).json({ error: result.error });
    return;
  }
  const status = await getIntroStatus();
  res.json({ ok: true, status });
});

// --- Signature Jobs & Processing ---
app.get('/api/audio/jobs', requireAdmin, async (_req: Request, res: Response) => {
  const jobs = await readAllJobs();
  res.json({ jobs: Object.values(jobs) });
});

app.post(
  '/api/audio/process',
  requireAdmin,
  uploadAudio.single('audio'),
  async (req: Request, res: Response) => {
    const file = req.file;
    try {
      const trackId = sanitizeId(String(req.body?.trackId || `trk_${Date.now()}`));
      const trackTitle = String(req.body?.trackTitle || 'Faixa Sem Título').slice(0, 120);
      const artistName = String(req.body?.artistName || 'Artista Nil-Son').slice(0, 120);
      const introVolume = req.body?.introVolume ? Number(req.body.introVolume) : 0.85;
      const manualPoint1Sec =
        req.body?.manualPoint1Sec !== undefined && req.body?.manualPoint1Sec !== ''
          ? Number(req.body.manualPoint1Sec)
          : undefined;
      const manualPoint2Sec =
        req.body?.manualPoint2Sec !== undefined && req.body?.manualPoint2Sec !== ''
          ? Number(req.body.manualPoint2Sec)
          : undefined;
      const forceReprocess = req.body?.forceReprocess === 'true' || req.body?.forceReprocess === true;

      let sourcePath = '';

      if (file) {
        sourcePath = file.path;
      } else if (req.body?.sourceAudioPath) {
        // Confined check: allow referencing public/audio/ or storage/originals/ or storage/submissions/
        const requested = String(req.body.sourceAudioPath);
        const fileName = path.basename(requested);
        const candidatePublic = path.resolve(process.cwd(), 'public', 'audio', fileName);
        const candidateOrig = path.resolve(ORIGINALS_DIR, fileName);
        const candidateSub = path.resolve(SUBMISSIONS_DIR, fileName);

        if (
          requested.startsWith('/audio/') &&
          candidatePublic.startsWith(path.resolve(process.cwd(), 'public', 'audio') + path.sep) &&
          fs.existsSync(candidatePublic)
        ) {
          sourcePath = candidatePublic;
        } else if (
          fs.existsSync(candidateOrig) &&
          candidateOrig.startsWith(ORIGINALS_DIR + path.sep)
        ) {
          sourcePath = candidateOrig;
        } else if (
          fs.existsSync(candidateSub) &&
          candidateSub.startsWith(SUBMISSIONS_DIR + path.sep)
        ) {
          sourcePath = candidateSub;
        } else {
          // Check existing original stored under trackId
          const origFiles = fs.readdirSync(ORIGINALS_DIR).filter((f) => f.startsWith(`${trackId}.`));
          if (origFiles.length > 0) {
            sourcePath = path.join(ORIGINALS_DIR, origFiles[0]);
          }
        }
      } else {
        const origFiles = fs.readdirSync(ORIGINALS_DIR).filter((f) => f.startsWith(`${trackId}.`));
        if (origFiles.length > 0) {
          sourcePath = path.join(ORIGINALS_DIR, origFiles[0]);
        }
      }

      if (!sourcePath || !fs.existsSync(sourcePath)) {
        res.status(400).json({ error: 'Ficheiro de áudio original não encontrado para processar.' });
        return;
      }

      const job = await processTrackSignature({
        trackId,
        trackTitle,
        artistName,
        inputPath: sourcePath,
        introVolume,
        manualPoint1Sec,
        manualPoint2Sec,
        forceReprocess,
      });

      if (file && fs.existsSync(file.path)) {
        await fsp.unlink(file.path).catch(() => {});
      }

      res.json({ ok: true, job });
    } catch (err: any) {
      if (file && fs.existsSync(file.path)) {
        await fsp.unlink(file.path).catch(() => {});
      }
      res.status(500).json({ error: err?.message || 'Erro no processamento de assinatura sonora.' });
    }
  }
);

app.post('/api/audio/approve', requireAdmin, async (req: Request, res: Response) => {
  try {
    const trackId = sanitizeId(String(req.body?.trackId || ''));
    const jobs = await readAllJobs();
    const job = jobs[trackId];
    if (!job || job.state !== 'Concluído' || !job.signedFile || !fs.existsSync(job.signedFile)) {
      res.status(400).json({
        error: 'A aprovação só é permitida após as duas assinaturas serem incorporadas e validadas.',
      });
      return;
    }
    job.approvedForPublish = true;
    job.updatedAt = new Date().toISOString();
    job.history.push({
      timestamp: job.updatedAt,
      state: 'Concluído',
      detail: 'Processamento aprovado pelo administrador para publicação pública.',
    });
    jobs[trackId] = job;
    await fsp.writeFile(path.join(STORAGE_ROOT, 'signature-jobs.json'), JSON.stringify(jobs, null, 2));
    res.json({ ok: true, job });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Falha ao aprovar assinatura.' });
  }
});

// Admin-only Original Audio Streaming
app.get('/api/audio/original/:trackId', requireAdmin, (req: Request, res: Response) => {
  try {
    const trackId = sanitizeId(req.params.trackId);
    const files = fs.readdirSync(ORIGINALS_DIR).filter((f) => f.startsWith(`${trackId}.`));
    if (files.length === 0) {
      res.status(404).json({ error: 'Áudio original não encontrado.' });
      return;
    }
    const resolved = path.resolve(ORIGINALS_DIR, files[0]);
    if (!resolved.startsWith(ORIGINALS_DIR + path.sep)) {
      res.status(403).end();
      return;
    }
    res.sendFile(resolved);
  } catch {
    res.status(400).end();
  }
});

// Public Signed Audio Streaming & Download
app.get('/api/audio/signed/:trackId', (req: Request, res: Response) => {
  try {
    const trackId = sanitizeId(req.params.trackId);
    const signedPath = path.resolve(SIGNED_DIR, `${trackId}.mp3`);
    if (!signedPath.startsWith(SIGNED_DIR + path.sep) || !fs.existsSync(signedPath)) {
      res.status(404).json({ error: 'Versão assinada ainda não disponível.' });
      return;
    }
    if (req.query.download === '1') {
      const filename = String(req.query.filename || `nil-son-${trackId}.mp3`).replace(/[^a-zA-Z0-9._ -]/g, '');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.sendFile(signedPath);
  } catch {
    res.status(400).end();
  }
});

// --- Admin Image Upload & Serving ---
app.post('/api/media/image', requireAdmin, uploadImage.single('image'), async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Envie uma imagem JPG, PNG ou WEBP válida.' });
    return;
  }
  try {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXTS.has(ext) ? ext : '.jpg';
    const filename = `img_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}${safeExt}`;
    const dest = path.resolve(MEDIA_DIR, filename);
    if (!dest.startsWith(MEDIA_DIR + path.sep)) {
      throw new Error('Caminho inválido.');
    }
    await fsp.rename(file.path, dest);
    res.json({ ok: true, url: `/api/media/${filename}` });
  } catch (err: any) {
    await fsp.unlink(file.path).catch(() => {});
    res.status(400).json({ error: err?.message || 'Erro ao guardar imagem.' });
  }
});

app.get('/api/media/:filename', (req: Request, res: Response) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(MEDIA_DIR, safeName);
  if (!resolved.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.sendFile(resolved);
});

// --- Public Track Submissions ("ENVIAR MÚSICA") ---
const uploadSubmission = multer({
  dest: SUBMISSIONS_DIR,
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.fieldname === 'audio' && (file.mimetype.startsWith('audio/') || ALLOWED_AUDIO_EXTS.has(ext))) {
      cb(null, true);
    } else if (
      file.fieldname === 'cover' &&
      (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png' || file.mimetype === 'image/webp') &&
      ALLOWED_IMAGE_EXTS.has(ext)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Tipo de ficheiro não permitido na submissão.'));
    }
  },
});

async function readSubmissions(): Promise<any[]> {
  if (!fs.existsSync(SUBMISSIONS_JSON)) return [];
  try {
    return JSON.parse(await fsp.readFile(SUBMISSIONS_JSON, 'utf-8'));
  } catch {
    return [];
  }
}

app.post(
  '/api/submissions',
  uploadSubmission.fields([
    { name: 'audio', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const audio = files?.audio?.[0];
      const cover = files?.cover?.[0];

      const artistName = String(req.body?.artistName || '').trim();
      const title = String(req.body?.title || '').trim();
      const genre = String(req.body?.genre || 'Afro House').trim();
      const whatsapp = String(req.body?.whatsapp || '').trim();
      const email = String(req.body?.email || '').trim();
      const producer = String(req.body?.producer || '').trim();
      const socialLink = String(req.body?.socialLink || '').trim();
      const description = String(req.body?.description || '').trim();
      const authorized = req.body?.authorized === 'true' || req.body?.authorized === true;

      if (!artistName || !title || !whatsapp || !authorized) {
        res.status(400).json({ error: 'Preencha todos os campos obrigatórios e confirme a autorização.' });
        return;
      }

      const subId = `sub_${Date.now().toString(36)}`;
      const trackId = `trk_${Date.now().toString(36)}`;

      let storedAudioName = '';
      let durationSec = 180;
      let filesize = '0 MB';

      if (audio) {
        const ext = path.extname(audio.originalname) || '.mp3';
        storedAudioName = `${trackId}${ext}`;
        const destOrig = path.join(ORIGINALS_DIR, storedAudioName);
        await fsp.rename(audio.path, destOrig);
        filesize = `${(audio.size / (1024 * 1024)).toFixed(1)} MB`;
        try {
          const probed = await probeAudio(destOrig);
          durationSec = Math.round(probed.duration);
        } catch {}
      }

      let storedCoverUrl = '';
      if (cover) {
        const cExt = path.extname(cover.originalname) || '.jpg';
        const coverName = `${trackId}_cover${cExt}`;
        await fsp.rename(cover.path, path.join(SUBMISSIONS_DIR, coverName));
        storedCoverUrl = `/api/submissions/media/${coverName}`;
      }

      const submission = {
        id: subId,
        trackId,
        artistName,
        title,
        genre,
        producer,
        whatsapp,
        email,
        socialLink,
        description,
        authorized,
        hasAudioFile: Boolean(audio),
        audioFileName: storedAudioName,
        coverUrl: storedCoverUrl,
        durationSec,
        filesize,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      };

      const list = await readSubmissions();
      list.unshift(submission);
      await fsp.writeFile(SUBMISSIONS_JSON, JSON.stringify(list, null, 2));

      res.json({ ok: true, submission });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao submeter música.' });
    }
  }
);

app.get('/api/submissions', requireAdmin, async (_req: Request, res: Response) => {
  const list = await readSubmissions();
  res.json({ submissions: list });
});

app.get('/api/submissions/media/:filename', (req: Request, res: Response) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(SUBMISSIONS_DIR, safeName);
  if (!resolved.startsWith(SUBMISSIONS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.sendFile(resolved);
});

// =========================================================================
// DUAL ECOSYSTEM: LISTENER & ARTIST ACCOUNTS, BOOKING, FEATS & MODERATION
// =========================================================================

async function readJsonArray<T = any>(filePath: string): Promise<T[]> {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(await fsp.readFile(filePath, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJsonArray(filePath: string, data: any[]): Promise<void> {
  await fsp.writeFile(filePath, JSON.stringify(data, null, 2));
}

function signUserToken(user: { id: string; role: string; artistId?: string; name: string }): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      artistId: user.artistId || null,
      name: user.name,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyUserToken(token: string): { sub: string; role: string; artistId?: string | null; name: string; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!parsed?.exp || Date.now() > parsed.exp || !parsed?.sub) return null;
    return parsed;
  } catch {
    return null;
  }
}

function stripPassword(user: any) {
  if (!user) return null;
  const { passwordHash: _ph, salt: _s, ...safe } = user;
  return safe;
}

function sanitizePublicArtist(artist: any) {
  if (!artist) return null;
  const privacy = artist.privacySettings || {};
  const pricingMode = artist.booking?.pricingMode || (artist.booking?.negotiableOrConsult ? 'negotiable' : 'fixed');
  const allowPrice =
    Boolean(privacy.showPricesPublicly) &&
    pricingMode !== 'hidden' &&
    pricingMode !== 'consult';

  const booking = artist.booking
    ? privacy.showBookingPublicly === false
      ? {
          availableForBooking: false,
          countries: [],
          cities: [],
          eventTypes: [],
          currency: artist.booking.currency || 'AOA',
          negotiableOrConsult: true,
          pricingMode: 'hidden',
        }
      : {
          ...artist.booking,
          professionalWhatsapp: privacy.showPublicWhatsapp
            ? artist.booking.professionalWhatsapp
            : undefined,
          bookingEmail: privacy.showPublicEmail ? artist.booking.bookingEmail : undefined,
          minimumFee: allowPrice ? artist.booking.minimumFee : undefined,
          pricingMode: privacy.showPricesPublicly ? pricingMode : 'hidden',
        }
    : undefined;
  const collaborations = artist.collaborations
    ? {
        ...artist.collaborations,
        collabContact:
          privacy.showPublicEmail || privacy.showPublicWhatsapp
            ? artist.collaborations.collabContact
            : undefined,
      }
    : undefined;
  const socialLinks = artist.socialLinks
    ? {
        ...artist.socialLinks,
        whatsapp: privacy.showPublicWhatsapp ? artist.socialLinks.whatsapp : undefined,
      }
    : undefined;
  return {
    ...artist,
    booking,
    collaborations,
    socialLinks,
  };
}

async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Sessão de utilizador necessária.' });
    return;
  }
  const decoded = verifyUserToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Sessão expirada ou inválida.' });
    return;
  }
  const users = await readJsonArray(USERS_JSON);
  const found = users.find((u) => u.id === decoded.sub);
  if (!found) {
    res.status(401).json({ error: 'Conta não encontrada.' });
    return;
  }
  if (found.accountStatus === 'suspended') {
    res.status(403).json({ error: 'Esta conta encontra-se suspensa pela administração.' });
    return;
  }
  (req as any).user = found;
  next();
}

function requireArtist(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  if (!user || user.role !== 'artist') {
    res.status(403).json({ error: 'Acesso restrito a contas de artista.' });
    return;
  }
  next();
}

// Public avatar/cover upload for listener & artist onboarding
app.post('/api/users/media/image', uploadImage.single('image'), async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Envie uma imagem JPG, PNG ou WEBP válida.' });
    return;
  }
  try {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXTS.has(ext) ? ext : '.jpg';
    const filename = `usr_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}${safeExt}`;
    const dest = path.resolve(MEDIA_DIR, filename);
    if (!dest.startsWith(MEDIA_DIR + path.sep)) {
      throw new Error('Caminho inválido.');
    }
    await fsp.rename(file.path, dest);
    res.json({ ok: true, url: `/api/media/${filename}` });
  } catch (err: any) {
    await fsp.unlink(file.path).catch(() => {});
    res.status(400).json({ error: err?.message || 'Erro ao guardar imagem.' });
  }
});

// Register Listener or Artist
app.post('/api/users/register', async (req: Request, res: Response) => {
  try {
    const role = req.body?.role === 'artist' ? 'artist' : req.body?.role === 'listener' ? 'listener' : null;
    if (!role) {
      res.status(400).json({ error: 'Seleccione um tipo de conta válido (Ouvinte ou Artista).' });
      return;
    }

    const name = String(req.body?.name || req.body?.artistProfile?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();

    if (!name || !email || !email.includes('@')) {
      res.status(400).json({ error: 'Informe um nome e um e-mail válido.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'A palavra-passe deve ter pelo menos 6 caracteres.' });
      return;
    }

    const users = await readJsonArray(USERS_JSON);
    if (users.some((u) => u.email?.toLowerCase() === email)) {
      res.status(409).json({ error: 'Já existe uma conta registada com este e-mail.' });
      return;
    }

    const userId = `usr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPasscode(password, salt);

    let artistProfile: any = null;
    let artistId: string | undefined;

    if (role === 'artist') {
      const rawProfile = req.body?.artistProfile || {};
      const artistName = String(rawProfile.name || name).trim();
      const slugBase = artistName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      artistId = `artist_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;

      artistProfile = {
        ...rawProfile,
        id: artistId,
        userId,
        slug: `${slugBase || artistId}-${crypto.randomBytes(2).toString('hex')}`,
        name: artistName,
        monthlyListeners: 0,
        followersCount: 0,
        profileViews: 0,
        totalDownloads: 0,
        totalPlays: 0,
        verified: false,
        isFeatured: false,
        moderationStatus: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const artistsList = await readJsonArray(ARTISTS_JSON);
      artistsList.unshift(artistProfile);
      await writeJsonArray(ARTISTS_JSON, artistsList);
    }

    const newUser = {
      id: userId,
      name,
      email,
      role,
      salt,
      passwordHash,
      avatarUrl: String(req.body?.avatarUrl || artistProfile?.avatarUrl || '').trim() || undefined,
      country: String(req.body?.country || artistProfile?.country || '').trim() || undefined,
      favoriteGenres: Array.isArray(req.body?.favoriteGenres) ? req.body.favoriteGenres : [],
      followedArtistIds: [],
      artistId,
      genre: artistProfile?.genres?.[0] || req.body?.genre || undefined,
      whatsapp: artistProfile?.booking?.professionalWhatsapp || req.body?.whatsapp || undefined,
      accountStatus: 'active',
      moderationStatus: role === 'artist' ? 'pending' : 'approved',
      hasCompletedOnboarding: true,
      registeredAt: new Date().toISOString(),
    };

    users.unshift(newUser);
    await writeJsonArray(USERS_JSON, users);

    const token = signUserToken(newUser);
    res.json({
      ok: true,
      token,
      user: stripPassword(newUser),
      artistProfile,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao criar conta.' });
  }
});

// Login Listener or Artist
app.post('/api/users/login', async (req: Request, res: Response) => {
  try {
    const identifier = String(req.body?.email || req.body?.identifier || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();
    if (!identifier || !password) {
      res.status(400).json({ error: 'Informe o e-mail e a palavra-passe.' });
      return;
    }

    const users = await readJsonArray(USERS_JSON);
    const found = users.find(
      (u) =>
        u.email?.toLowerCase() === identifier ||
        u.name?.toLowerCase() === identifier
    );
    if (!found) {
      res.status(401).json({ error: 'Conta não encontrada.' });
      return;
    }
    if (found.accountStatus === 'suspended') {
      res.status(403).json({ error: 'Esta conta foi suspensa pela administração.' });
      return;
    }

    const attemptHash = hashPasscode(password, found.salt);
    const h1 = Buffer.from(attemptHash, 'hex');
    const h2 = Buffer.from(found.passwordHash, 'hex');
    if (h1.length !== h2.length || !crypto.timingSafeEqual(h1, h2)) {
      res.status(401).json({ error: 'Palavra-passe incorreta.' });
      return;
    }

    let artistProfile = null;
    if (found.role === 'artist' && found.artistId) {
      const artistsList = await readJsonArray(ARTISTS_JSON);
      artistProfile = artistsList.find((a) => a.id === found.artistId) || null;
    }

    const token = signUserToken(found);
    res.json({
      ok: true,
      token,
      user: stripPassword(found),
      artistProfile,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao iniciar sessão.' });
  }
});

app.get('/api/users/me', requireUser, async (req: Request, res: Response) => {
  const user = (req as any).user;
  let artistProfile = null;
  if (user.role === 'artist' && user.artistId) {
    const artistsList = await readJsonArray(ARTISTS_JSON);
    artistProfile = artistsList.find((a) => a.id === user.artistId) || null;
  }
  res.json({ ok: true, user: stripPassword(user), artistProfile });
});

app.put('/api/users/profile', requireUser, async (req: Request, res: Response) => {
  try {
    const current = (req as any).user;
    const users = await readJsonArray(USERS_JSON);
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    // Explicitly allow only safe profile fields (never role/accountStatus)
    const updated = {
      ...users[idx],
      name: req.body?.name ? String(req.body.name).trim() : users[idx].name,
      country: req.body?.country !== undefined ? String(req.body.country).trim() : users[idx].country,
      avatarUrl: req.body?.avatarUrl !== undefined ? String(req.body.avatarUrl).trim() : users[idx].avatarUrl,
      favoriteGenres: Array.isArray(req.body?.favoriteGenres)
        ? req.body.favoriteGenres
        : users[idx].favoriteGenres,
      followedArtistIds: Array.isArray(req.body?.followedArtistIds)
        ? req.body.followedArtistIds
        : users[idx].followedArtistIds,
    };
    users[idx] = updated;
    await writeJsonArray(USERS_JSON, users);
    res.json({ ok: true, user: stripPassword(updated) });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao atualizar perfil.' });
  }
});

// Safe legacy account migration (assigns role without erasing user data)
app.post('/api/users/migrate-role', requireUser, async (req: Request, res: Response) => {
  try {
    const current = (req as any).user;
    const targetRole = req.body?.role === 'artist' ? 'artist' : req.body?.role === 'listener' ? 'listener' : null;
    if (!targetRole) {
      res.status(400).json({ error: 'Tipo de conta inválido.' });
      return;
    }
    const users = await readJsonArray(USERS_JSON);
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Conta não encontrada.' });
      return;
    }
    users[idx] = {
      ...users[idx],
      role: targetRole,
      hasCompletedOnboarding: targetRole === 'listener' ? true : Boolean(req.body?.artistProfile),
    };
    await writeJsonArray(USERS_JSON, users);
    const token = signUserToken(users[idx]);
    res.json({ ok: true, token, user: stripPassword(users[idx]) });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao migrar conta.' });
  }
});

// Artist Profile Create/Update (strictly Artist only)
app.post('/api/artists/profile', requireUser, requireArtist, async (req: Request, res: Response) => {
  try {
    const current = (req as any).user;
    const payload = req.body?.artistProfile || {};
    if (!String(payload.name || current.name || '').trim()) {
      res.status(400).json({ error: 'O nome artístico é obrigatório.' });
      return;
    }

    const artistsList = await readJsonArray(ARTISTS_JSON);
    const existingIdx = artistsList.findIndex(
      (a) => a.id === current.artistId || a.userId === current.id
    );

    const artistId =
      existingIdx >= 0
        ? artistsList[existingIdx].id
        : current.artistId || `artist_${Date.now().toString(36)}`;

    const updatedProfile = {
      ...(existingIdx >= 0 ? artistsList[existingIdx] : {}),
      ...payload,
      id: artistId,
      userId: current.id,
      // Prevent artists from self-verifying or self-approving moderation
      verified: existingIdx >= 0 ? artistsList[existingIdx].verified : false,
      isFeatured: existingIdx >= 0 ? artistsList[existingIdx].isFeatured : false,
      moderationStatus: existingIdx >= 0 ? artistsList[existingIdx].moderationStatus : 'pending',
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      artistsList[existingIdx] = updatedProfile;
    } else {
      artistsList.unshift(updatedProfile);
    }
    await writeJsonArray(ARTISTS_JSON, artistsList);

    const users = await readJsonArray(USERS_JSON);
    const uIdx = users.findIndex((u) => u.id === current.id);
    if (uIdx >= 0) {
      users[uIdx].artistId = artistId;
      users[uIdx].name = updatedProfile.name || users[uIdx].name;
      users[uIdx].avatarUrl = updatedProfile.avatarUrl || users[uIdx].avatarUrl;
      users[uIdx].hasCompletedOnboarding = true;
      await writeJsonArray(USERS_JSON, users);
    }

    res.json({ ok: true, artistProfile: updatedProfile });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao guardar perfil de artista.' });
  }
});

// Public Sanitized Approved Artists List (never leaks private contacts or unapproved/suspended profiles)
app.get('/api/artists/public', async (req: Request, res: Response) => {
  const list = await readJsonArray(ARTISTS_JSON);
  const q = String(req.query?.q || '').trim().toLowerCase();
  const artistType = String(req.query?.artistType || '').trim().toLowerCase();
  const genre = String(req.query?.genre || '').trim().toLowerCase();
  const locationQ = String(req.query?.location || '').trim().toLowerCase();

  const publicVisible = list
    .filter((a) => a.moderationStatus === 'approved')
    .filter((a) => {
      if (q && !String(a.name || '').toLowerCase().includes(q)) return false;
      if (artistType && String(a.artistType || '').toLowerCase() !== artistType) return false;
      if (genre) {
        const allGenres = [...(a.genres || []), ...(a.secondaryGenres || [])].map((g: string) => g.toLowerCase());
        if (!allGenres.includes(genre)) return false;
      }
      if (locationQ) {
        const locStr = `${a.province || ''} ${a.city || ''} ${a.country || ''} ${a.location || ''}`.toLowerCase();
        if (!locStr.includes(locationQ)) return false;
      }
      return true;
    })
    .map(sanitizePublicArtist);
  res.json({ artists: publicVisible });
});

app.post('/api/artists/:id/view', async (req: Request, res: Response) => {
  const targetId = String(req.params.id || '');
  const list = await readJsonArray(ARTISTS_JSON);
  const idx = list.findIndex((a) => a.id === targetId || a.slug === targetId);
  if (idx >= 0) {
    list[idx].profileViews = Number(list[idx].profileViews || 0) + 1;
    await writeJsonArray(ARTISTS_JSON, list);
  }
  res.json({ ok: true });
});

app.post('/api/artists/:id/follow', requireUser, async (req: Request, res: Response) => {
  const current = (req as any).user;
  const targetArtistId = String(req.params.id || '');
  const users = await readJsonArray(USERS_JSON);
  const uIdx = users.findIndex((u) => u.id === current.id);
  if (uIdx === -1) {
    res.status(404).json({ error: 'Conta não encontrada.' });
    return;
  }

  const prevFollowed: string[] = Array.isArray(users[uIdx].followedArtistIds)
    ? users[uIdx].followedArtistIds
    : [];
  const alreadyFollowing = prevFollowed.includes(targetArtistId);
  const nextFollowed = alreadyFollowing
    ? prevFollowed.filter((id) => id !== targetArtistId)
    : [...prevFollowed, targetArtistId];
  users[uIdx].followedArtistIds = nextFollowed;
  await writeJsonArray(USERS_JSON, users);

  const artistsList = await readJsonArray(ARTISTS_JSON);
  const aIdx = artistsList.findIndex((a) => a.id === targetArtistId);
  if (aIdx >= 0) {
    const count = Number(artistsList[aIdx].followersCount || 0);
    artistsList[aIdx].followersCount = Math.max(0, count + (alreadyFollowing ? -1 : 1));
    await writeJsonArray(ARTISTS_JSON, artistsList);
  }

  res.json({
    ok: true,
    following: !alreadyFollowing,
    followedArtistIds: nextFollowed,
  });
});

// Opportunity Requests: Booking & Feats (routed privately to target artist)
app.post('/api/requests/booking', async (req: Request, res: Response) => {
  try {
    const targetArtistId = String(req.body?.targetArtistId || '').trim();
    const requesterName = String(req.body?.requesterName || '').trim();
    const email = String(req.body?.email || '').trim();
    const whatsapp = String(req.body?.whatsapp || '').trim();
    const eventType = String(req.body?.eventType || '').trim();
    const eventDate = String(req.body?.eventDate || '').trim();
    const venue = String(req.body?.venue || '').trim() || 'A confirmar';
    const country = String(req.body?.country || '').trim();
    const provinceCity = String(req.body?.provinceCity || '').trim();
    const city = String(req.body?.city || provinceCity || '').trim();
    const message = String(req.body?.message || '').trim();
    const additionalNotes = String(req.body?.additionalNotes || '').trim() || undefined;

    if (!targetArtistId || !requesterName || !email || !whatsapp || !eventType || !eventDate || !message) {
      res.status(400).json({ error: 'Preencha todos os campos obrigatórios do pedido de booking.' });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = token ? verifyUserToken(token) : null;

    const item = {
      id: `book_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
      targetArtistId,
      targetArtistName: String(req.body?.targetArtistName || 'Artista').trim(),
      senderUserId: decoded?.sub || undefined,
      requesterName,
      companyName: String(req.body?.companyName || '').trim() || undefined,
      email,
      whatsapp,
      eventType,
      eventDate,
      venue,
      country,
      provinceCity: provinceCity || city,
      city,
      estimatedBudget: String(req.body?.estimatedBudget || '').trim() || undefined,
      message,
      additionalNotes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const list = await readJsonArray(BOOKINGS_JSON);
    list.unshift(item);
    await writeJsonArray(BOOKINGS_JSON, list);

    const notifs = await readJsonArray(NOTIFICATIONS_JSON);
    notifs.unshift({
      id: `ntf_${Date.now().toString(36)}`,
      targetArtistId,
      type: 'booking',
      title: `Novo pedido de Booking de ${requesterName}`,
      body: `${eventType} em ${city || country || 'local a confirmar'} (${eventDate}).`,
      read: false,
      relatedId: item.id,
      createdAt: item.createdAt,
    });
    await writeJsonArray(NOTIFICATIONS_JSON, notifs);

    res.json({ ok: true, request: item });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao enviar pedido de booking.' });
  }
});

app.post('/api/requests/feat', async (req: Request, res: Response) => {
  try {
    const targetArtistId = String(req.body?.targetArtistId || '').trim();
    const proponentName = String(req.body?.proponentName || req.body?.artistName || '').trim();
    const artistName = String(req.body?.artistName || proponentName || '').trim();
    const email = String(req.body?.email || '').trim();
    const whatsapp = String(req.body?.whatsapp || '').trim();
    const genre = String(req.body?.genre || '').trim();
    const projectTitle = String(req.body?.projectTitle || '').trim();
    const collabType = String(req.body?.collabType || '').trim();
    const contact = String(req.body?.contact || whatsapp || email || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!targetArtistId || !artistName || !projectTitle || !collabType || !contact || !message) {
      res.status(400).json({ error: 'Preencha todos os campos obrigatórios da proposta de feat.' });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = token ? verifyUserToken(token) : null;

    const item = {
      id: `feat_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
      targetArtistId,
      targetArtistName: String(req.body?.targetArtistName || 'Artista').trim(),
      senderUserId: decoded?.sub || undefined,
      proponentName: proponentName || artistName,
      artistName,
      email: email || undefined,
      whatsapp: whatsapp || undefined,
      genre: genre || 'Outro',
      projectTitle,
      collabType,
      demoLink: String(req.body?.demoLink || '').trim() || undefined,
      deadline: String(req.body?.deadline || '').trim() || undefined,
      proposedConditions: String(req.body?.proposedConditions || 'A combinar').trim(),
      contact,
      message,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const list = await readJsonArray(FEATS_JSON);
    list.unshift(item);
    await writeJsonArray(FEATS_JSON, list);

    const notifs = await readJsonArray(NOTIFICATIONS_JSON);
    notifs.unshift({
      id: `ntf_${Date.now().toString(36)}`,
      targetArtistId,
      type: 'feat',
      title: `Nova proposta de Feat de ${artistName}`,
      body: `${collabType} — Projecto "${projectTitle}".`,
      read: false,
      relatedId: item.id,
      createdAt: item.createdAt,
    });
    await writeJsonArray(NOTIFICATIONS_JSON, notifs);

    res.json({ ok: true, proposal: item });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao enviar proposta de feat.' });
  }
});

// Scoped Requests & Notifications for Logged-In Artist (only owner sees incoming requests)
app.get('/api/requests/my', requireUser, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const bookings = await readJsonArray(BOOKINGS_JSON);
  const feats = await readJsonArray(FEATS_JSON);
  const notifs = await readJsonArray(NOTIFICATIONS_JSON);

  const isArtist = user.role === 'artist' && Boolean(user.artistId);

  const myBookings = isArtist
    ? bookings.filter((b) => b.targetArtistId === user.artistId || b.senderUserId === user.id)
    : bookings.filter((b) => b.senderUserId === user.id);

  const myFeats = isArtist
    ? feats.filter((f) => f.targetArtistId === user.artistId || f.senderUserId === user.id)
    : feats.filter((f) => f.senderUserId === user.id);

  const myNotifs = isArtist
    ? notifs.filter((n) => n.targetArtistId === user.artistId)
    : [];

  res.json({
    ok: true,
    bookings: myBookings,
    feats: myFeats,
    notifications: myNotifs,
  });
});

app.post('/api/requests/:kind/:id/respond', requireUser, requireArtist, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const kind = req.params.kind;
  const reqId = req.params.id;
  const status = req.body?.status;
  const reply = String(req.body?.reply || '').trim();
  const proposedFee = req.body?.proposedFee !== undefined ? String(req.body.proposedFee).trim() : undefined;
  const proposedTerms = req.body?.proposedTerms !== undefined ? String(req.body.proposedTerms).trim() : undefined;

  if (!['booking', 'feat'].includes(kind)) {
    res.status(400).json({ error: 'Tipo de pedido inválido.' });
    return;
  }
  const allowedStatuses = [
    'pending',
    'negotiating',
    'accepted',
    'rejected',
    'completed',
    'cancelled',
    'replied',
  ];
  if (!allowedStatuses.includes(status)) {
    res.status(400).json({ error: 'Estado de resposta inválido.' });
    return;
  }

  const file = kind === 'booking' ? BOOKINGS_JSON : FEATS_JSON;
  const list = await readJsonArray(file);
  const idx = list.findIndex((item) => item.id === reqId);
  if (idx === -1) {
    res.status(404).json({ error: 'Solicitação não encontrada.' });
    return;
  }
  if (list[idx].targetArtistId !== user.artistId) {
    res.status(403).json({ error: 'Sem permissão para responder a solicitações de outro artista.' });
    return;
  }

  list[idx] = {
    ...list[idx],
    status,
    artistReply: reply || list[idx].artistReply,
    proposedFee: proposedFee !== undefined && proposedFee !== '' ? proposedFee : list[idx].proposedFee,
    proposedTerms: proposedTerms !== undefined && proposedTerms !== '' ? proposedTerms : list[idx].proposedTerms,
    respondedAt: new Date().toISOString(),
  };
  await writeJsonArray(file, list);
  res.json({ ok: true, item: list[idx] });
});

app.post('/api/notifications/:id/read', requireUser, requireArtist, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const list = await readJsonArray(NOTIFICATIONS_JSON);
  const next = list.map((n) =>
    n.id === req.params.id && n.targetArtistId === user.artistId ? { ...n, read: true } : n
  );
  await writeJsonArray(NOTIFICATIONS_JSON, next);
  res.json({ ok: true });
});

// Profile Reports (Denúncias)
app.post('/api/reports', async (req: Request, res: Response) => {
  const targetArtistId = String(req.body?.targetArtistId || '').trim();
  const reason = String(req.body?.reason || '').trim();
  const details = String(req.body?.details || '').trim();
  if (!targetArtistId || !reason) {
    res.status(400).json({ error: 'Informe o motivo da denúncia.' });
    return;
  }
  const report = {
    id: `rep_${Date.now().toString(36)}`,
    targetArtistId,
    targetArtistName: String(req.body?.targetArtistName || 'Artista').trim(),
    reporterName: String(req.body?.reporterName || 'Utilizador').trim(),
    reason,
    details,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  const list = await readJsonArray(REPORTS_JSON);
  list.unshift(report);
  await writeJsonArray(REPORTS_JSON, list);
  res.json({ ok: true, report });
});

// Admin Overview & Moderation Endpoints
app.get('/api/admin/users-overview', requireAdmin, async (_req: Request, res: Response) => {
  const users = (await readJsonArray(USERS_JSON)).map(stripPassword);
  const artists = await readJsonArray(ARTISTS_JSON);
  const bookings = await readJsonArray(BOOKINGS_JSON);
  const feats = await readJsonArray(FEATS_JSON);
  const reports = await readJsonArray(REPORTS_JSON);
  res.json({
    ok: true,
    listeners: users.filter((u) => u?.role === 'listener'),
    artistAccounts: users.filter((u) => u?.role === 'artist'),
    artists,
    bookings,
    feats,
    reports,
  });
});

app.post('/api/admin/artists/:id/moderate', requireAdmin, async (req: Request, res: Response) => {
  const artistId = String(req.params.id || '');
  const moderationStatus = req.body?.moderationStatus;
  const isFeatured = req.body?.isFeatured;
  const verified = req.body?.verified;

  const artistsList = await readJsonArray(ARTISTS_JSON);
  const idx = artistsList.findIndex((a) => a.id === artistId);
  if (idx >= 0) {
    if (moderationStatus) artistsList[idx].moderationStatus = moderationStatus;
    if (typeof isFeatured === 'boolean') artistsList[idx].isFeatured = isFeatured;
    if (typeof verified === 'boolean') artistsList[idx].verified = verified;
    artistsList[idx].updatedAt = new Date().toISOString();
    await writeJsonArray(ARTISTS_JSON, artistsList);
  }

  if (moderationStatus) {
    const users = await readJsonArray(USERS_JSON);
    const updatedUsers = users.map((u) =>
      u.artistId === artistId
        ? {
            ...u,
            moderationStatus,
            accountStatus: moderationStatus === 'suspended' ? 'suspended' : 'active',
          }
        : u
    );
    await writeJsonArray(USERS_JSON, updatedUsers);

    const notifs = await readJsonArray(NOTIFICATIONS_JSON);
    notifs.unshift({
      id: `ntf_${Date.now().toString(36)}`,
      targetArtistId: artistId,
      type: 'moderation',
      title: `Estado do perfil atualizado: ${moderationStatus}`,
      body:
        moderationStatus === 'approved'
          ? 'O teu perfil profissional foi aprovado pela equipa NIL-SON MUSIC.'
          : moderationStatus === 'suspended'
          ? 'O teu perfil foi temporariamente suspenso pela moderação.'
          : 'O teu perfil requer ajustes para publicação.',
      read: false,
      createdAt: new Date().toISOString(),
    });
    await writeJsonArray(NOTIFICATIONS_JSON, notifs);
  }

  res.json({ ok: true, artist: idx >= 0 ? artistsList[idx] : null });
});

app.post('/api/admin/accounts/:id/status', requireAdmin, async (req: Request, res: Response) => {
  const userId = String(req.params.id || '');
  const accountStatus = req.body?.accountStatus === 'suspended' ? 'suspended' : 'active';
  const users = await readJsonArray(USERS_JSON);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Conta não encontrada.' });
    return;
  }
  users[idx].accountStatus = accountStatus;
  await writeJsonArray(USERS_JSON, users);
  res.json({ ok: true, user: stripPassword(users[idx]) });
});

app.post('/api/admin/reports/:id/resolve', requireAdmin, async (req: Request, res: Response) => {
  const repId = String(req.params.id || '');
  const status = req.body?.status === 'dismissed' ? 'dismissed' : 'resolved';
  const list = await readJsonArray(REPORTS_JSON);
  const idx = list.findIndex((r) => r.id === repId);
  if (idx === -1) {
    res.status(404).json({ error: 'Denúncia não encontrada.' });
    return;
  }
  list[idx] = { ...list[idx], status, resolvedAt: new Date().toISOString() };
  await writeJsonArray(REPORTS_JSON, list);
  res.json({ ok: true, report: list[idx] });
});

// --- Vite Middleware (Dev) or Static Dist (Prod) ---
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NIL-SON MUSIC server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
