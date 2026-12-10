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

export async function fetchDropboxOAuthStatus(token: string): Promise<{
  ok: boolean;
  configured: boolean;
  connected: boolean;
  readyForAuthFlow?: boolean;
  dropbox?: {
    appFolderAccessible?: boolean;
    accountName?: string;
    rootType?: string;
  };
  error?: string;
}> {
  const res = await fetch('/api/dropbox/status', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Não foi possível verificar o estado da Dropbox.');
  }
  return data;
}

export async function requestDropboxAuthUrl(token: string): Promise<{
  ok: boolean;
  authUrl: string;
  expiresInSeconds?: number;
}> {
  const res = await fetch('/api/dropbox/auth', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok || !data?.authUrl) {
    throw new Error(data?.error || 'Não foi possível iniciar a ligação OAuth com a Dropbox.');
  }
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

export async function submitTrackViaDropboxPipeline(params: {
  artistName: string;
  title: string;
  genre: string;
  producer: string;
  whatsapp: string;
  email: string;
  socialLink: string;
  description: string;
  audioFile: File;
  coverFile: File | null;
  durationSec?: number;
}): Promise<{
  ok: true;
  submission: any;
}> {
  const prepareRes = await fetch('/api/submissions/dropbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'prepare',
      artistName: params.artistName,
      title: params.title,
      genre: params.genre,
      producer: params.producer,
      whatsapp: params.whatsapp,
      email: params.email,
      socialLink: params.socialLink,
      description: params.description,
      authorized: true,
      audio: {
        filename: params.audioFile.name,
        contentType: params.audioFile.type,
        sizeBytes: params.audioFile.size,
      },
      cover: params.coverFile
        ? {
            filename: params.coverFile.name,
            contentType: params.coverFile.type,
            sizeBytes: params.coverFile.size,
          }
        : null,
    }),
  });

  const prepareData = await prepareRes.json().catch(() => null);
  if (!prepareRes.ok || !prepareData?.ok) {
    const err = new Error(prepareData?.error || 'Falha ao preparar envio para a Dropbox.') as Error & {
      code?: string;
      status?: number;
    };
    err.code = prepareData?.code;
    err.status = prepareRes.status;
    throw err;
  }

  const audioUploadRes = await fetch(prepareData.audioUploadUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: params.audioFile,
  });
  if (!audioUploadRes.ok) {
    throw new Error('Falha ao enviar o ficheiro de áudio para a Dropbox.');
  }

  if (params.coverFile && prepareData.coverUploadUrl) {
    const coverUploadRes = await fetch(prepareData.coverUploadUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: params.coverFile,
    });
    if (!coverUploadRes.ok) {
      throw new Error('Falha ao enviar a imagem de capa para a Dropbox.');
    }
  }

  const completeRes = await fetch('/api/submissions/dropbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'complete',
      submissionToken: prepareData.submissionToken,
      artistName: params.artistName,
      title: params.title,
      genre: params.genre,
      producer: params.producer,
      whatsapp: params.whatsapp,
      email: params.email,
      socialLink: params.socialLink,
      description: params.description,
      authorized: true,
      durationSec: params.durationSec ?? 180,
    }),
  });

  const completeData = await completeRes.json().catch(() => null);
  if (!completeRes.ok || !completeData?.ok) {
    throw new Error(completeData?.error || 'Não foi possível concluir o registo da submissão.');
  }

  return completeData;
}

export async function fetchServerSubmissions(token: string): Promise<any[]> {
  const res = await fetch(apiUrl('/api/submissions'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.submissions || [];
}

export async function uploadAdminImage(file: File, token: string): Promise<string | null> {
  try {
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch(apiUrl('/api/media/image'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.url ? apiUrl(data.url) : null;
  } catch {
    return null;
  }
}

export async function fetchAuthorizedBlobUrl(path: string, token: string): Promise<string> {
  const res = await fetch(apiUrl(path), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Não foi possível obter o áudio autenticado.');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// =========================================================================
// DUAL ECOSYSTEM API CLIENT (LISTENER & ARTIST)
// =========================================================================

export async function uploadUserImage(file: File): Promise<string | null> {
  try {
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch(apiUrl('/api/users/media/image'), {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.url ? apiUrl(data.url) : null;
  } catch {
    return null;
  }
}

export async function registerUserAccount(payload: {
  role: 'listener' | 'artist';
  name: string;
  email: string;
  password: string;
  avatarUrl?: string;
  country?: string;
  favoriteGenres?: string[];
  artistProfile?: any;
}): Promise<{ ok: boolean; token?: string; user?: any; artistProfile?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/users/register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Erro ao criar conta.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function loginUserAccount(payload: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; token?: string; user?: any; artistProfile?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/users/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Credenciais inválidas.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function updateUserProfileServer(
  token: string,
  payload: { name?: string; country?: string; avatarUrl?: string; favoriteGenres?: string[]; followedArtistIds?: string[] }
): Promise<{ ok: boolean; user?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/users/profile'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function saveArtistProfileServer(
  token: string,
  artistProfile: any
): Promise<{ ok: boolean; artistProfile?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/artists/profile'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ artistProfile }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data?.error || 'Erro ao guardar perfil.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function fetchPublicArtistsServer(): Promise<any[] | null> {
  try {
    const res = await fetch(apiUrl('/api/artists/public'));
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.artists) ? data.artists : null;
  } catch {
    return null;
  }
}

export async function recordArtistViewServer(artistId: string): Promise<void> {
  try {
    await fetch(apiUrl(`/api/artists/${encodeURIComponent(artistId)}/view`), { method: 'POST' });
  } catch {}
}

export async function toggleFollowArtistServer(
  token: string,
  artistId: string
): Promise<{ ok: boolean; following?: boolean; followedArtistIds?: string[] }> {
  try {
    const res = await fetch(apiUrl(`/api/artists/${encodeURIComponent(artistId)}/follow`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function submitBookingRequestServer(
  payload: any,
  token?: string | null
): Promise<{ ok: boolean; request?: any; error?: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(apiUrl('/api/requests/booking'), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data?.error || 'Erro ao enviar pedido de booking.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function submitFeatProposalServer(
  payload: any,
  token?: string | null
): Promise<{ ok: boolean; proposal?: any; error?: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(apiUrl('/api/requests/feat'), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data?.error || 'Erro ao enviar proposta de feat.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function fetchMyRequestsServer(token: string): Promise<{
  ok: boolean;
  bookings?: any[];
  feats?: any[];
  notifications?: any[];
}> {
  try {
    const res = await fetch(apiUrl('/api/requests/my'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function respondOpportunityServer(
  token: string,
  kind: 'booking' | 'feat',
  id: string,
  status: 'pending' | 'negotiating' | 'accepted' | 'rejected' | 'completed' | 'cancelled' | 'replied',
  reply?: string,
  extras?: { proposedFee?: string; proposedTerms?: string }
): Promise<{ ok: boolean; item?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl(`/api/requests/${kind}/${encodeURIComponent(id)}/respond`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status,
        reply,
        proposedFee: extras?.proposedFee,
        proposedTerms: extras?.proposedTerms,
      }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data?.error || 'Erro ao responder.' };
    return data;
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function submitReportServer(payload: any): Promise<{ ok: boolean; report?: any; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/reports'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'OFFLINE_MODE' };
  }
}

export async function fetchAdminUsersOverview(token: string): Promise<{
  ok: boolean;
  listeners?: any[];
  artistAccounts?: any[];
  artists?: any[];
  bookings?: any[];
  feats?: any[];
  reports?: any[];
}> {
  try {
    const res = await fetch(apiUrl('/api/admin/users-overview'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function moderateArtistServer(
  token: string,
  artistId: string,
  payload: { moderationStatus?: string; isFeatured?: boolean; verified?: boolean }
): Promise<{ ok: boolean; artist?: any }> {
  try {
    const res = await fetch(apiUrl(`/api/admin/artists/${encodeURIComponent(artistId)}/moderate`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function updateAccountStatusServer(
  token: string,
  userId: string,
  accountStatus: 'active' | 'suspended'
): Promise<{ ok: boolean; user?: any }> {
  try {
    const res = await fetch(apiUrl(`/api/admin/accounts/${encodeURIComponent(userId)}/status`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ accountStatus }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function resolveReportServer(
  token: string,
  reportId: string,
  status: 'resolved' | 'dismissed'
): Promise<{ ok: boolean; report?: any }> {
  try {
    const res = await fetch(apiUrl(`/api/admin/reports/${encodeURIComponent(reportId)}/resolve`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

