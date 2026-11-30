import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';

const execFileAsync = promisify(execFile);

export const OFFICIAL_INTRO_DROPBOX_URL =
  'https://www.dropbox.com/scl/fi/xv9vzzmjew8hxi7ibzv1t/Gravacao-4.m4a?rlkey=ja5dscsp0k3uh3wtw2w5pp42r&st=m0ohmef5&dl=1';

export type SignatureState =
  | 'Aguardando'
  | 'A analisar áudio'
  | 'A inserir assinatura 1/2'
  | 'A inserir assinatura 2/2'
  | 'A exportar'
  | 'Concluído'
  | 'Revisão manual'
  | 'Erro';

export interface SignatureHistoryEntry {
  timestamp: string;
  state: SignatureState;
  detail: string;
}

export interface SignatureJobRecord {
  trackId: string;
  trackTitle: string;
  artistName: string;
  state: SignatureState;
  originalFile?: string;
  signedFile?: string;
  originalUrl?: string;
  signedUrl?: string;
  point1Sec: number | null;
  point2Sec: number | null;
  introDurationSec: number;
  introVolume: number;
  trackDurationSec: number;
  waveformBars: number[];
  approvedForPublish: boolean;
  errorMessage?: string;
  manualReviewReason?: string;
  updatedAt: string;
  history: SignatureHistoryEntry[];
}

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const INTRO_DIR = path.join(STORAGE_ROOT, 'intro');
export const ORIGINALS_DIR = path.join(STORAGE_ROOT, 'originals');
export const SIGNED_DIR = path.join(STORAGE_ROOT, 'signed');
export const SUBMISSIONS_DIR = path.join(STORAGE_ROOT, 'submissions');
export const JOBS_FILE = path.join(STORAGE_ROOT, 'signature-jobs.json');
export const INTRO_META_FILE = path.join(INTRO_DIR, 'intro-meta.json');
export const INTRO_PATH = path.join(INTRO_DIR, 'official-intro.m4a');

const activeProcessingLocks = new Set<string>();

export function sanitizeId(raw: string): string {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned || cleaned.length > 64) {
    throw new Error('Identificador inválido');
  }
  return cleaned;
}

export function ensureStorageDirs(): void {
  [STORAGE_ROOT, INTRO_DIR, ORIGINALS_DIR, SIGNED_DIR, SUBMISSIONS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export async function probeAudio(filePath: string): Promise<{ duration: number; size: number; formatName: string }> {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration,size,format_name',
    '-of', 'json',
    filePath,
  ]);
  const parsed = JSON.parse(stdout || '{}');
  const dur = Number(parsed?.format?.duration || 0);
  const size = Number(parsed?.format?.size || 0);
  const formatName = String(parsed?.format?.format_name || 'unknown');
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new Error('Ficheiro de áudio inválido ou sem duração detectável');
  }
  return { duration: dur, size, formatName };
}

export async function getIntroStatus(): Promise<{
  available: boolean;
  duration: number;
  size: number;
  source: 'dropbox_official' | 'manual_upload' | 'missing';
  url: string;
  updatedAt?: string;
}> {
  ensureStorageDirs();
  if (!fs.existsSync(INTRO_PATH)) {
    return { available: false, duration: 0, size: 0, source: 'missing', url: '' };
  }
  try {
    const info = await probeAudio(INTRO_PATH);
    let source: 'dropbox_official' | 'manual_upload' = 'dropbox_official';
    let updatedAt: string | undefined;
    if (fs.existsSync(INTRO_META_FILE)) {
      try {
        const meta = JSON.parse(fs.readFileSync(INTRO_META_FILE, 'utf-8'));
        if (meta.source === 'manual_upload') source = 'manual_upload';
        updatedAt = meta.updatedAt;
      } catch {}
    }
    return {
      available: true,
      duration: Number(info.duration.toFixed(2)),
      size: info.size,
      source,
      url: '/api/audio/intro/file',
      updatedAt,
    };
  } catch {
    return { available: false, duration: 0, size: 0, source: 'missing', url: '' };
  }
}

export async function fetchOfficialIntroFromDropbox(): Promise<{ ok: boolean; error?: string }> {
  ensureStorageDirs();
  const tempPath = `${INTRO_PATH}.tmp`;
  try {
    const response = await fetch(OFFICIAL_INTRO_DROPBOX_URL, { redirect: 'follow' });
    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status} ao transferir o intro do Dropbox.` };
    }
    const arrayBuffer = await response.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);
    if (buf.length < 4000) {
      return { ok: false, error: 'O Dropbox não devolveu um ficheiro de áudio válido.' };
    }
    await fsp.writeFile(tempPath, buf);
    await probeAudio(tempPath);
    await fsp.rename(tempPath, INTRO_PATH);
    await fsp.writeFile(
      INTRO_META_FILE,
      JSON.stringify({ source: 'dropbox_official', updatedAt: new Date().toISOString() }, null, 2)
    );
    return { ok: true };
  } catch (err: any) {
    if (fs.existsSync(tempPath)) {
      await fsp.unlink(tempPath).catch(() => {});
    }
    return { ok: false, error: err?.message || 'Erro ao obter o ficheiro oficial do Dropbox.' };
  }
}

export async function readAllJobs(): Promise<Record<string, SignatureJobRecord>> {
  ensureStorageDirs();
  if (!fs.existsSync(JOBS_FILE)) return {};
  try {
    const raw = await fsp.readFile(JOBS_FILE, 'utf-8');
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
}

async function saveJobRecord(job: SignatureJobRecord): Promise<void> {
  ensureStorageDirs();
  const all = await readAllJobs();
  all[job.trackId] = job;
  await fsp.writeFile(JOBS_FILE, JSON.stringify(all, null, 2));
}

function appendHistory(job: SignatureJobRecord, state: SignatureState, detail: string): void {
  job.state = state;
  job.updatedAt = new Date().toISOString();
  job.history.push({
    timestamp: job.updatedAt,
    state,
    detail,
  });
}

/**
 * Analyzes real PCM RMS energy using FFmpeg across 0.5s windows.
 * Finds 2 distinct low-energy regions (pauses/transitions) avoiding vocal/chorus peaks.
 */
export async function analyzeAudioRms(
  inputPath: string,
  introDurationSec: number
): Promise<{
  durationSec: number;
  waveformBars: number[];
  point1Sec: number | null;
  point2Sec: number | null;
  needsManualReview: boolean;
  manualReviewReason?: string;
}> {
  const probed = await probeAudio(inputPath);
  const durationSec = probed.duration;

  // Decode audio to 8kHz mono s16le raw PCM via FFmpeg
  const { stdout } = await execFileAsync(
    'ffmpeg',
    ['-v', 'error', '-i', inputPath, '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'],
    { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 }
  );

  const pcm = stdout as unknown as Buffer;
  const sampleRate = 8000;
  const samplesPerHalfSec = sampleRate / 2; // 4000 samples = 0.5s window
  const totalSamples = Math.floor(pcm.length / 2);
  const windowRms: number[] = [];

  for (let start = 0; start < totalSamples; start += samplesPerHalfSec) {
    const end = Math.min(totalSamples, start + samplesPerHalfSec);
    let sumSq = 0;
    const count = end - start;
    if (count <= 0) continue;
    for (let i = start; i < end; i++) {
      const sample = pcm.readInt16LE(i * 2) / 32768;
      sumSq += sample * sample;
    }
    windowRms.push(Math.sqrt(sumSq / count));
  }

  if (windowRms.length < 10 || durationSec < Math.max(20, introDurationSec * 2 + 4)) {
    const bars = downsampleWaveform(windowRms, 64);
    return {
      durationSec,
      waveformBars: bars,
      point1Sec: null,
      point2Sec: null,
      needsManualReview: true,
      manualReviewReason:
        'Faixa demasiado curta para inserir duas assinaturas sonoras sem sobreposição de voz ou cortes.',
    };
  }

  const maxRms = Math.max(...windowRms, 0.0001);
  const meanRms = windowRms.reduce((a, b) => a + b, 0) / windowRms.length;
  const stdRms = Math.sqrt(
    windowRms.reduce((acc, v) => acc + Math.pow(v - meanRms, 2), 0) / windowRms.length
  );

  const windowDur = 0.5;
  const introWindows = Math.max(2, Math.ceil(introDurationSec / windowDur));
  // Compute moving average energy over a window equal to intro duration
  const spanScores: { startSec: number; energy: number }[] = [];
  for (let i = 2; i <= windowRms.length - introWindows - 2; i++) {
    let sum = 0;
    for (let j = 0; j < introWindows; j++) {
      sum += windowRms[i + j];
    }
    spanScores.push({
      startSec: Number((i * windowDur).toFixed(2)),
      energy: sum / introWindows,
    });
  }

  if (spanScores.length < 4) {
    return {
      durationSec,
      waveformBars: downsampleWaveform(windowRms, 64),
      point1Sec: null,
      point2Sec: null,
      needsManualReview: true,
      manualReviewReason: 'Sem janelas suficientes para duas inserções independentes.',
    };
  }

  // Divide track into Early/Transition Zone (first 46%) and Late/Breakdown Zone (52%..end)
  const zoneASplit = durationSec * 0.46;
  const zoneBSplit = durationSec * 0.52;

  const zoneA = spanScores.filter((s) => s.startSec <= zoneASplit);
  const zoneB = spanScores.filter((s) => s.startSec >= zoneBSplit);

  const sortedA = [...zoneA].sort((a, b) => a.energy - b.energy);
  const sortedB = [...zoneB].sort((a, b) => a.energy - b.energy);

  const bestA = sortedA[0];
  // Ensure minimum separation between Signature 1 and Signature 2
  const minSeparation = Math.max(introDurationSec + 4, durationSec * 0.25);
  const bestB = sortedB.find((b) => bestA && b.startSec - bestA.startSec >= minSeparation) || sortedB[0];

  const waveformBars = downsampleWaveform(windowRms, 64);

  // Check if energy contrast is too flat (e.g., loud continuous brickwall without quiet zones)
  const hasDynamicQuietZones =
    bestA &&
    bestB &&
    bestB.startSec - bestA.startSec >= minSeparation &&
    (stdRms / Math.max(meanRms, 0.0001) >= 0.08 ||
      bestA.energy < meanRms * 0.92 ||
      bestB.energy < meanRms * 0.92);

  if (!bestA || !bestB || !hasDynamicQuietZones) {
    return {
      durationSec,
      waveformBars,
      point1Sec: bestA ? bestA.startSec : null,
      point2Sec: bestB ? bestB.startSec : null,
      needsManualReview: true,
      manualReviewReason:
        'Não foram detectadas duas zonas distintas de baixa energia sonora sem risco de sobreposição vocal. Encaminhada para revisão manual.',
    };
  }

  return {
    durationSec,
    waveformBars,
    point1Sec: bestA.startSec,
    point2Sec: bestB.startSec,
    needsManualReview: false,
  };
}

function downsampleWaveform(values: number[], targetCount: number): number[] {
  if (values.length === 0) return Array(targetCount).fill(0.15);
  const maxVal = Math.max(...values, 0.0001);
  const result: number[] = [];
  for (let i = 0; i < targetCount; i++) {
    const start = Math.floor((i * values.length) / targetCount);
    const end = Math.max(start + 1, Math.floor(((i + 1) * values.length) / targetCount));
    let sum = 0;
    for (let j = start; j < end; j++) {
      sum += values[j] || 0;
    }
    const norm = Math.min(1, Math.max(0.08, (sum / (end - start)) / maxVal));
    result.push(Number(norm.toFixed(3)));
  }
  return result;
}

export async function processTrackSignature(params: {
  trackId: string;
  trackTitle: string;
  artistName: string;
  inputPath: string;
  introVolume?: number;
  manualPoint1Sec?: number;
  manualPoint2Sec?: number;
  forceReprocess?: boolean;
}): Promise<SignatureJobRecord> {
  ensureStorageDirs();
  const safeId = sanitizeId(params.trackId);

  if (activeProcessingLocks.has(safeId)) {
    throw new Error('Esta música já se encontra em processamento de assinatura sonora.');
  }

  const existingJobs = await readAllJobs();
  const existing = existingJobs[safeId];
  if (
    existing &&
    existing.state === 'Concluído' &&
    existing.signedFile &&
    fs.existsSync(existing.signedFile) &&
    !params.forceReprocess &&
    params.manualPoint1Sec === undefined &&
    params.manualPoint2Sec === undefined
  ) {
    return existing;
  }

  activeProcessingLocks.add(safeId);

  const introStatus = await getIntroStatus();
  if (!introStatus.available) {
    await fetchOfficialIntroFromDropbox();
  }
  const refreshedIntro = await getIntroStatus();
  if (!refreshedIntro.available) {
    activeProcessingLocks.delete(safeId);
    throw new Error(
      'O ficheiro oficial de assinatura sonora (.m4a) não está disponível. Carregue-o manualmente no painel ASSINATURA SONORA.'
    );
  }

  const introVolume = Math.max(0.1, Math.min(1.5, Number(params.introVolume ?? 0.85)));
  const ext = path.extname(params.inputPath) || '.mp3';
  const storedOriginalPath = path.join(ORIGINALS_DIR, `${safeId}${ext}`);
  const signedOutputPath = path.join(SIGNED_DIR, `${safeId}.mp3`);

  if (path.resolve(params.inputPath) !== path.resolve(storedOriginalPath)) {
    await fsp.copyFile(params.inputPath, storedOriginalPath);
  }

  const job: SignatureJobRecord = {
    trackId: safeId,
    trackTitle: params.trackTitle,
    artistName: params.artistName,
    state: 'Aguardando',
    originalFile: storedOriginalPath,
    signedFile: signedOutputPath,
    originalUrl: `/api/audio/original/${safeId}`,
    signedUrl: `/api/audio/signed/${safeId}`,
    point1Sec: null,
    point2Sec: null,
    introDurationSec: refreshedIntro.duration,
    introVolume,
    trackDurationSec: 0,
    waveformBars: [],
    approvedForPublish: false,
    updatedAt: new Date().toISOString(),
    history: existing?.history ? [...existing.history] : [],
  };

  try {
    appendHistory(job, 'Aguardando', 'Ficheiro original recebido e validado para processamento.');
    await saveJobRecord(job);

    appendHistory(job, 'A analisar áudio', 'A analisar forma de onda e intensidade RMS para localizar zonas calmas.');
    await saveJobRecord(job);

    const analysis = await analyzeAudioRms(storedOriginalPath, refreshedIntro.duration);
    job.trackDurationSec = Number(analysis.durationSec.toFixed(2));
    job.waveformBars = analysis.waveformBars;

    const hasManualPoints =
      typeof params.manualPoint1Sec === 'number' &&
      typeof params.manualPoint2Sec === 'number' &&
      Number.isFinite(params.manualPoint1Sec) &&
      Number.isFinite(params.manualPoint2Sec);

    if (!hasManualPoints && analysis.needsManualReview) {
      job.point1Sec = analysis.point1Sec;
      job.point2Sec = analysis.point2Sec;
      job.manualReviewReason = analysis.manualReviewReason;
      appendHistory(job, 'Revisão manual', analysis.manualReviewReason || 'Encaminhada para revisão manual.');
      await saveJobRecord(job);
      return job;
    }

    const p1 = hasManualPoints
      ? Math.max(0.5, Math.min(job.trackDurationSec - refreshedIntro.duration - 2, params.manualPoint1Sec!))
      : analysis.point1Sec!;
    const p2 = hasManualPoints
      ? Math.max(p1 + refreshedIntro.duration + 2, Math.min(job.trackDurationSec - refreshedIntro.duration - 0.5, params.manualPoint2Sec!))
      : analysis.point2Sec!;

    job.point1Sec = Number(p1.toFixed(2));
    job.point2Sec = Number(p2.toFixed(2));

    appendHistory(
      job,
      'A inserir assinatura 1/2',
      `Assinatura 1/2 posicionada aos ${job.point1Sec}s (zona de menor energia RMS).`
    );
    await saveJobRecord(job);

    appendHistory(
      job,
      'A inserir assinatura 2/2',
      `Assinatura 2/2 posicionada aos ${job.point2Sec}s com transição suave.`
    );
    await saveJobRecord(job);

    appendHistory(job, 'A exportar', 'A misturar assinaturas e exportar MP3 final a 320 kbps.');
    await saveJobRecord(job);

    const delay1Ms = Math.round(job.point1Sec * 1000);
    const delay2Ms = Math.round(job.point2Sec * 1000);
    const fadeOutStart = Math.max(0.5, refreshedIntro.duration - 0.35).toFixed(2);
    const p1End = (job.point1Sec + refreshedIntro.duration).toFixed(2);
    const p2End = (job.point2Sec + refreshedIntro.duration).toFixed(2);

    // Gentle ducking on the music bed during the two signature windows + smooth fade in/out on intro
    const filterComplex = [
      `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume='if(between(t,${job.point1Sec},${p1End})+between(t,${job.point2Sec},${p2End}),0.55,1.0)':eval=frame[bed]`,
      `[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${introVolume},afade=t=in:st=0:d=0.25,afade=t=out:st=${fadeOutStart}:d=0.35,asplit=2[sig1_raw][sig2_raw]`,
      `[sig1_raw]adelay=${delay1Ms}|${delay1Ms}[sig1]`,
      `[sig2_raw]adelay=${delay2Ms}|${delay2Ms}[sig2]`,
      `[bed][sig1][sig2]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.96[out]`,
    ].join(';');

    const tempSignedPath = `${signedOutputPath}.tmp.mp3`;

    await execFileAsync('ffmpeg', [
      '-y',
      '-i', storedOriginalPath,
      '-i', INTRO_PATH,
      '-filter_complex', filterComplex,
      '-map', '[out]',
      '-c:a', 'libmp3lame',
      '-b:a', '320k',
      '-ar', '44100',
      '-ac', '2',
      '-metadata', `title=${params.trackTitle}`,
      '-metadata', `artist=${params.artistName}`,
      '-metadata', 'comment=NIL-SON MUSIC - Official Audio Signature',
      tempSignedPath,
    ]);

    // Validate exported file with ffprobe
    const verified = await probeAudio(tempSignedPath);
    if (verified.size < 1000 || verified.duration <= 0) {
      throw new Error('Validação do ficheiro exportado falhou.');
    }

    await fsp.rename(tempSignedPath, signedOutputPath);

    appendHistory(
      job,
      'Concluído',
      `MP3 final validado (${(verified.size / 1024).toFixed(0)} KB, ${verified.duration.toFixed(1)}s) com duas assinaturas incorporadas.`
    );
    job.errorMessage = undefined;
    job.manualReviewReason = undefined;
    await saveJobRecord(job);
    return job;
  } catch (err: any) {
    const message = err?.message || 'Erro durante o processamento FFmpeg.';
    job.errorMessage = message;
    appendHistory(job, 'Erro', message);
    await saveJobRecord(job);
    throw err;
  } finally {
    activeProcessingLocks.delete(safeId);
  }
}
