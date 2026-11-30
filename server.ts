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

ensureStorageDirs();

const PORT = Number(process.env.PORT || 3000);
const ADMIN_AUTH_FILE = path.join(STORAGE_ROOT, 'admin-auth.json');
const SUBMISSIONS_JSON = path.join(STORAGE_ROOT, 'submissions.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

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
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : queryToken;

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
const uploadAudio = multer({
  dest: path.join(STORAGE_ROOT, 'tmp'),
  limits: { fileSize: 40 * 1024 * 1024 },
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

// --- Public Track Submissions ("ENVIAR MÚSICA") ---
const uploadSubmission = multer({
  dest: SUBMISSIONS_DIR,
  limits: { fileSize: 40 * 1024 * 1024 },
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
