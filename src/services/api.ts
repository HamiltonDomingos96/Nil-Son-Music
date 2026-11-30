import { SignatureJob } from '../types';

const WORKER_BASE = ((import.meta as any).env?.VITE_AUDIO_WORKER_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  return `${WORKER_BASE}${path}`;
}

export async function checkBackendHealth(): Promise<{
  ok: boolean;
  ffmpeg: boolean;
  introAvailable: boolean;
}> {
  try {
    const res = await fetch(apiUrl('/api/health'));
    if (!res.ok) return { ok: false, ffmpeg: false, introAvailable: false };
    return await res.json();
  } catch {
    return { ok: false, ffmpeg: false, introAvailable: false };
  }
}

export async function fetchAdminAuthStatus(): Promise<{
  configuredViaEnv: boolean;
  needsSetup: boolean;
  offline?: boolean;
}> {
  try {
    const res = await fetch(apiUrl('/api/auth/admin/status'));
    if (!res.ok) throw new Error('Status error');
    return await res.json();
  } catch {
    return { configuredViaEnv: false, needsSetup: false, offline: true };
  }
}

export async function setupAdminPasscode(passcode: string): Promise<{ ok: boolean; token?: string; name?: string; error?: string }> {
  const res = await fetch(apiUrl('/api/auth/admin/setup'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data.error || 'Erro ao configurar acesso.' };
  return data;
}

export async function loginAdminPasscode(passcode: string): Promise<{ ok: boolean; token?: string; name?: string; error?: string; needsSetup?: boolean }> {
  const res = await fetch(apiUrl('/api/auth/admin/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data.error || 'Palavra-passe incorreta.', needsSetup: data.needsSetup };
  return data;
}

export async function fetchIntroStatus(): Promise<{
  available: boolean;
  duration: number;
  size: number;
  source: 'dropbox_official' | 'manual_upload' | 'missing';
  url: string;
  updatedAt?: string;
}> {
  const res = await fetch(apiUrl('/api/audio/intro/status'));
  if (!res.ok) {
    return { available: false, duration: 0, size: 0, source: 'missing', url: '' };
  }
  return await res.json();
}

export async function uploadIntroM4a(file: File, token: string): Promise<any> {
  const fd = new FormData();
  fd.append('intro', file);
  const res = await fetch(apiUrl('/api/audio/intro'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro ao carregar o ficheiro intro.');
  return data;
}

export async function fetchOfficialIntroDropbox(token: string): Promise<any> {
  const res = await fetch(apiUrl('/api/audio/intro/fetch-dropbox'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro ao obter o intro oficial do Dropbox.');
  return data;
}

export async function fetchSignatureJobs(token: string): Promise<SignatureJob[]> {
  const res = await fetch(apiUrl('/api/audio/jobs'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.jobs || [];
}

export async function processAudioSignature(params: {
  token: string;
  trackId: string;
  trackTitle: string;
  artistName: string;
  audioFile?: File | null;
  sourceAudioPath?: string;
  introVolume?: number;
  manualPoint1Sec?: number;
  manualPoint2Sec?: number;
  forceReprocess?: boolean;
}): Promise<SignatureJob> {
  const fd = new FormData();
  fd.append('trackId', params.trackId);
  fd.append('trackTitle', params.trackTitle);
  fd.append('artistName', params.artistName);
  if (params.introVolume !== undefined) fd.append('introVolume', String(params.introVolume));
  if (params.manualPoint1Sec !== undefined) fd.append('manualPoint1Sec', String(params.manualPoint1Sec));
  if (params.manualPoint2Sec !== undefined) fd.append('manualPoint2Sec', String(params.manualPoint2Sec));
  if (params.forceReprocess) fd.append('forceReprocess', 'true');
  if (params.audioFile) fd.append('audio', params.audioFile);
  else if (params.sourceAudioPath) fd.append('sourceAudioPath', params.sourceAudioPath);

  const res = await fetch(apiUrl('/api/audio/process'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${params.token}` },
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Falha no processamento FFmpeg.');
  return data.job;
}

export async function approveSignatureJob(trackId: string, token: string): Promise<SignatureJob> {
  const res = await fetch(apiUrl('/api/audio/approve'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ trackId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Não foi possível aprovar.');
  return data.job;
}

export async function submitPublicTrackForm(formData: FormData): Promise<any> {
  const res = await fetch(apiUrl('/api/submissions'), {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro ao enviar música.');
  return data;
}

export async function fetchServerSubmissions(token: string): Promise<any[]> {
  const res = await fetch(apiUrl('/api/submissions'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.submissions || [];
}
