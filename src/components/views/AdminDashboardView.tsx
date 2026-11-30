import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Volume2,
  Upload,
  RefreshCw,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Star,
  Plus,
  ExternalLink,
  MessageSquare,
  Sliders,
  BarChart3,
  Music,
  Inbox,
  Users,
  FileText,
  Megaphone,
  Lock,
} from 'lucide-react';
import {
  Track,
  Artist,
  GenreCategory,
  BlogArticle,
  BlogCategory,
  AdBanner,
  AdPlacement,
  PendingSubmission,
  SignatureJob,
  SignatureProcessingState,
} from '../../types';
import {
  apiUrl,
  fetchIntroStatus,
  uploadIntroM4a,
  fetchOfficialIntroDropbox,
  fetchSignatureJobs,
  processAudioSignature,
  approveSignatureJob,
  fetchServerSubmissions,
} from '../../services/api';
import { CoverArt } from '../CoverArt';
import defaultCover from '../../assets/images/cover_nilo_vibe_1796017081553.jpg';

type AdminTab =
  | 'dashboard'
  | 'signature'
  | 'tracks'
  | 'submissions'
  | 'artists'
  | 'blog'
  | 'ads';

const BLOG_CATEGORIES: BlogCategory[] = [
  'Música Angolana',
  'Notícias',
  'Lançamentos',
  'Hip-Hop',
  'Entrevistas',
  'Cultura',
  'Eventos',
  'Música Internacional',
];

const AD_PLACEMENTS: { id: AdPlacement; label: string }[] = [
  { id: 'hero_sponsor', label: 'Patrocínio Principal' },
  { id: 'between_sections', label: 'Entre Secções (Homepage)' },
  { id: 'download_page', label: 'Página / Modal de Download' },
  { id: 'article_inline', label: 'Dentro dos Artigos do Blog' },
  { id: 'promoted_track', label: 'Música Promovida' },
];

interface AdminDashboardViewProps {
  adminToken: string | null;
  adminName: string;
  tracks: Track[];
  artists: Artist[];
  genres: GenreCategory[];
  articles: BlogArticle[];
  adBanners: AdBanner[];
  pendingSubmissions: PendingSubmission[];
  visitCount: number;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayToggle: (track: Track) => void;
  onRequestAdminAuth: () => void;
  onLogoutAdmin: () => void;
  onUpdateTrack: (track: Track) => void;
  onAddTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onSetFeaturedTrack: (trackId: string) => void;
  onApproveSubmission: (submission: PendingSubmission, signedJob?: SignatureJob) => void;
  onRejectSubmission: (submissionId: string, reason?: string) => void;
  onAddArtist: (artist: Artist) => void;
  onAddArticle: (article: BlogArticle) => void;
  onDeleteArticle: (articleId: string) => void;
  onUpsertAdBanner: (banner: AdBanner) => void;
  onDeleteAdBanner: (bannerId: string) => void;
  onShowToast: (msg: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminToken,
  adminName,
  tracks,
  artists,
  genres,
  articles,
  adBanners,
  pendingSubmissions,
  visitCount,
  currentTrack,
  isPlaying,
  onPlayToggle,
  onRequestAdminAuth,
  onLogoutAdmin,
  onUpdateTrack,
  onAddTrack,
  onDeleteTrack,
  onSetFeaturedTrack,
  onApproveSubmission,
  onRejectSubmission,
  onAddArtist,
  onAddArticle,
  onDeleteArticle,
  onUpsertAdBanner,
  onDeleteAdBanner,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // --- Signature Studio State ---
  const [introStatus, setIntroStatus] = useState<{
    available: boolean;
    duration: number;
    size: number;
    source: string;
    url: string;
    updatedAt?: string;
  } | null>(null);
  const [jobs, setJobs] = useState<SignatureJob[]>([]);
  const [selectedJobTrackId, setSelectedJobTrackId] = useState<string>(tracks[0]?.id || '');
  const [introVolume, setIntroVolume] = useState<number>(0.85);
  const [manualP1, setManualP1] = useState<string>('');
  const [manualP2, setManualP2] = useState<string>('');
  const [customAudioFile, setCustomAudioFile] = useState<File | null>(null);
  const [processingStateLabel, setProcessingStateLabel] = useState<SignatureProcessingState | null>(null);
  const [isIntroLoading, setIsIntroLoading] = useState(false);

  // A/B Audio Preview element inside Admin
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [previewPlayingUrl, setPreviewPlayingUrl] = useState<string | null>(null);

  // Server submissions merge
  const [serverSubmissions, setServerSubmissions] = useState<any[]>([]);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // --- New Track Form ---
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackArtist, setNewTrackArtist] = useState(artists[0]?.name || '');
  const [newTrackGenre, setNewTrackGenre] = useState('Afro House');
  const [newTrackProducer, setNewTrackProducer] = useState('');
  const [newTrackDesc, setNewTrackDesc] = useState('');
  const [newTrackAudio, setNewTrackAudio] = useState<File | null>(null);
  const [newTrackCover, setNewTrackCover] = useState<File | null>(null);
  const [isAddingTrack, setIsAddingTrack] = useState(false);

  // --- New Artist Form ---
  const [newArtistName, setNewArtistName] = useState('');
  const [newArtistBio, setNewArtistBio] = useState('');
  const [newArtistGenre, setNewArtistGenre] = useState('Afro House');
  const [newArtistInsta, setNewArtistInsta] = useState('');

  // --- New Blog Article Form ---
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtCategory, setNewArtCategory] = useState<BlogCategory>('Música Angolana');
  const [newArtExcerpt, setNewArtExcerpt] = useState('');
  const [newArtContent, setNewArtContent] = useState('');
  const [newArtTags, setNewArtTags] = useState('');

  // --- New Ad Banner Form ---
  const [newAdPlacement, setNewAdPlacement] = useState<AdPlacement>('between_sections');
  const [newAdAdvertiser, setNewAdAdvertiser] = useState('');
  const [newAdHeadline, setNewAdHeadline] = useState('');
  const [newAdUrl, setNewAdUrl] = useState('/enviar-musica');
  const [newAdCta, setNewAdCta] = useState('Saber Mais');

  useEffect(() => {
    if (!adminToken) return;
    fetchIntroStatus().then(setIntroStatus).catch(() => {});
    fetchSignatureJobs(adminToken).then(setJobs).catch(() => {});
    fetchServerSubmissions(adminToken).then(setServerSubmissions).catch(() => {});
  }, [adminToken]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  if (!adminToken) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#191919] border border-white/10 text-[#FFD600] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Área Administrativa Protegida</h1>
        <p className="text-sm text-[#A1A1A1]">
          Autentique-se com a palavra-passe administrativa verificada pelo servidor para gerir o catálogo, o motor FFmpeg de Assinatura Sonora, o blog e os anúncios.
        </p>
        <button
          type="button"
          onClick={onRequestAdminAuth}
          className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-sm"
        >
          Iniciar Sessão Admin
        </button>
      </div>
    );
  }

  const togglePreviewAudio = (url: string) => {
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.onended = () => setPreviewPlayingUrl(null);
    }
    const audio = previewAudioRef.current;
    if (previewPlayingUrl === url && !audio.paused) {
      audio.pause();
      setPreviewPlayingUrl(null);
      return;
    }
    audio.src = url;
    audio.play().then(() => setPreviewPlayingUrl(url)).catch(() => {
      onShowToast('Não foi possível reproduzir este ficheiro de áudio.');
    });
  };

  const selectedTrack = tracks.find((t) => t.id === selectedJobTrackId) || tracks[0];
  const activeJob = jobs.find((j) => j.trackId === selectedJobTrackId);

  const handleUploadIntro = async (file: File) => {
    setIsIntroLoading(true);
    try {
      const res = await uploadIntroM4a(file, adminToken);
      setIntroStatus(res.status);
      onShowToast('Intro oficial atualizado com sucesso!');
    } catch (err: any) {
      onShowToast(err?.message || 'Erro ao carregar o intro.');
    } finally {
      setIsIntroLoading(false);
    }
  };

  const handleFetchDropboxIntro = async () => {
    setIsIntroLoading(true);
    try {
      const res = await fetchOfficialIntroDropbox(adminToken);
      setIntroStatus(res.status);
      onShowToast('Intro oficial obtido do Dropbox e validado!');
    } catch (err: any) {
      onShowToast(err?.message || 'Falha ao obter do Dropbox. Use o carregamento manual M4A.');
    } finally {
      setIsIntroLoading(false);
    }
  };

  const handleRunSignatureProcessing = async (forceReprocess = false) => {
    if (!selectedTrack && !customAudioFile) {
      onShowToast('Seleccione uma faixa ou carregue um ficheiro de áudio.');
      return;
    }

    const targetId = selectedTrack?.id || `trk_${Date.now().toString(36)}`;
    const targetTitle = selectedTrack?.title || customAudioFile?.name || 'Faixa';
    const targetArtist = selectedTrack?.artist || 'Artista Nil-Son';

    setProcessingStateLabel('A analisar áudio');
    const stepTimer1 = setTimeout(() => setProcessingStateLabel('A inserir assinatura 1/2'), 500);
    const stepTimer2 = setTimeout(() => setProcessingStateLabel('A inserir assinatura 2/2'), 1100);
    const stepTimer3 = setTimeout(() => setProcessingStateLabel('A exportar'), 1600);

    try {
      const job = await processAudioSignature({
        token: adminToken,
        trackId: targetId,
        trackTitle: targetTitle,
        artistName: targetArtist,
        audioFile: customAudioFile,
        sourceAudioPath: customAudioFile ? undefined : selectedTrack?.originalAudioUrl || selectedTrack?.audioUrl,
        introVolume,
        manualPoint1Sec: manualP1 !== '' ? Number(manualP1) : undefined,
        manualPoint2Sec: manualP2 !== '' ? Number(manualP2) : undefined,
        forceReprocess,
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setProcessingStateLabel(job.state);

      setJobs((prev) => [job, ...prev.filter((j) => j.trackId !== job.trackId)]);

      if (selectedTrack) {
        onUpdateTrack({
          ...selectedTrack,
          signatureStatus: job.state,
          signaturePoints:
            job.point1Sec !== null && job.point2Sec !== null
              ? [job.point1Sec, job.point2Sec]
              : undefined,
          signedAudioUrl: job.signedUrl ? apiUrl(job.signedUrl) : selectedTrack.signedAudioUrl,
        });
      }

      if (job.state === 'Concluído') {
        onShowToast(
          `Assinatura sonora aplicada em ${job.point1Sec}s e ${job.point2Sec}s! Ouça e aprove para publicar.`
        );
      } else if (job.state === 'Revisão manual') {
        onShowToast('Encaminhada para revisão manual: ajuste os pontos de inserção e reprocesse.');
      } else if (job.state === 'Erro') {
        onShowToast(job.errorMessage || 'Erro durante o processamento FFmpeg.');
      }
      setCustomAudioFile(null);
    } catch (err: any) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setProcessingStateLabel('Erro');
      onShowToast(err?.message || 'Erro no servidor de processamento de áudio.');
    }
  };

  const handleApproveJob = async (trackId: string) => {
    try {
      const job = await approveSignatureJob(trackId, adminToken);
      setJobs((prev) => prev.map((j) => (j.trackId === trackId ? job : j)));
      const trackMatch = tracks.find((t) => t.id === trackId);
      if (trackMatch && job.signedUrl) {
        const fullSignedUrl = apiUrl(job.signedUrl);
        onUpdateTrack({
          ...trackMatch,
          audioUrl: fullSignedUrl,
          signedAudioUrl: fullSignedUrl,
          signatureStatus: 'Concluído',
          publicationStatus: 'published',
          signaturePoints:
            job.point1Sec !== null && job.point2Sec !== null
              ? [job.point1Sec, job.point2Sec]
              : trackMatch.signaturePoints,
        });
      }
      onShowToast('Versão assinada aprovada! O download público servirá este ficheiro.');
    } catch (err: any) {
      onShowToast(err?.message || 'Não foi possível aprovar.');
    }
  };

  const handlePublishTrackWithSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackTitle.trim() || !newTrackArtist.trim() || !newTrackAudio) {
      onShowToast('Informe título, artista e ficheiro de áudio.');
      return;
    }

    setIsAddingTrack(true);
    const trackId = `trk_${Date.now().toString(36)}`;
    const slug = `${newTrackArtist}-${newTrackTitle}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    try {
      const job = await processAudioSignature({
        token: adminToken,
        trackId,
        trackTitle: newTrackTitle.trim(),
        artistName: newTrackArtist.trim(),
        audioFile: newTrackAudio,
        introVolume,
      });

      setJobs((prev) => [job, ...prev]);
      const coverUrl = newTrackCover ? URL.createObjectURL(newTrackCover) : defaultCover;

      const isSignedOk = job.state === 'Concluído' && Boolean(job.signedUrl);
      const approvedJob = isSignedOk ? await approveSignatureJob(trackId, adminToken) : job;
      const finalSignedUrl = approvedJob.signedUrl ? apiUrl(approvedJob.signedUrl) : '';

      const created: Track = {
        id: trackId,
        slug: slug || trackId,
        title: newTrackTitle.trim(),
        artist: newTrackArtist.trim(),
        producer: newTrackProducer.trim() || undefined,
        album: 'Single Oficial',
        duration: Math.round(job.trackDurationSec || 180),
        durationFormatted: `${Math.floor((job.trackDurationSec || 180) / 60)}:${String(
          Math.floor((job.trackDurationSec || 180) % 60)
        ).padStart(2, '0')}`,
        audioUrl: finalSignedUrl || URL.createObjectURL(newTrackAudio),
        originalAudioUrl: job.originalUrl ? apiUrl(job.originalUrl) : undefined,
        signedAudioUrl: finalSignedUrl || undefined,
        coverUrl,
        downloadsCount: 0,
        playsCount: 0,
        releaseDate: new Date().toISOString().slice(0, 10),
        genre: newTrackGenre,
        description: newTrackDesc.trim() || undefined,
        publicationStatus: approvedJob.approvedForPublish ? 'published' : 'draft',
        signatureStatus: approvedJob.state,
        signaturePoints:
          approvedJob.point1Sec !== null && approvedJob.point2Sec !== null
            ? [approvedJob.point1Sec, approvedJob.point2Sec]
            : undefined,
        filesize: `${(newTrackAudio.size / (1024 * 1024)).toFixed(1)} MB`,
        bitrate: '192 kbps MP3',
      };

      onAddTrack(created);
      setSelectedJobTrackId(trackId);

      if (created.publicationStatus === 'published') {
        onShowToast(`Faixa "${created.title}" assinada (2x intro) e publicada com sucesso!`);
      } else {
        onShowToast(
          `Faixa carregada em rascunho (${approvedJob.state}). Valide na aba Assinatura Sonora antes de publicar.`
        );
        setActiveTab('signature');
      }

      setNewTrackTitle('');
      setNewTrackProducer('');
      setNewTrackDesc('');
      setNewTrackAudio(null);
      setNewTrackCover(null);
    } catch (err: any) {
      onShowToast(err?.message || 'Erro ao processar nova faixa com FFmpeg.');
    } finally {
      setIsAddingTrack(false);
    }
  };

  // Dashboard Metrics (explicitly distinguishing demo vs real counts)
  const totalDownloads = tracks.reduce((acc, t) => acc + t.downloadsCount, 0);
  const totalPlays = tracks.reduce((acc, t) => acc + t.playsCount, 0);
  const demoTrackCount = tracks.filter((t) => t.isDemo).length;
  const pendingCount = pendingSubmissions.filter((s) => s.status === 'pending').length;

  const envFlags = {
    workerUrl: Boolean((import.meta as any).env?.VITE_AUDIO_WORKER_URL),
    ga4: Boolean((import.meta as any).env?.VITE_GA_MEASUREMENT_ID),
    adsense: Boolean((import.meta as any).env?.VITE_ADSENSE_CLIENT_ID),
    gsc: Boolean((import.meta as any).env?.VITE_GOOGLE_SITE_VERIFICATION),
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'signature', label: 'Assinatura Sonora', icon: Sliders },
    { id: 'tracks', label: 'Músicas', icon: Music },
    { id: 'submissions', label: `Submissões (${pendingCount})`, icon: Inbox },
    { id: 'artists', label: 'Artistas & Géneros', icon: Users },
    { id: 'blog', label: 'Blog', icon: FileText },
    { id: 'ads', label: 'Anúncios & SEO', icon: Megaphone },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Admin Top Header */}
      <div className="rounded-3xl bg-[#191919] border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#FFD600]">Painel Administrativo · {adminName}</p>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              Gestão NIL-SON MUSIC
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogoutAdmin}
          className="h-9 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white self-start sm:self-auto"
        >
          Terminar Sessão Admin
        </button>
      </div>

      {/* Horizontal Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#FFD600] text-[#101010]'
                  : 'bg-[#191919] text-[#A1A1A1] hover:text-white border border-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Total de Músicas</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">{tracks.length}</p>
              <p className="text-[11px] text-[#A1A1A1] mt-1">
                {demoTrackCount} demo · {tracks.length - demoTrackCount} reais
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Total de Artistas</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">{artists.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Artigos no Blog</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">{articles.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Submissões Pendentes</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#FFD600] mt-1">{pendingCount}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Downloads (Sessão/Local)</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
                {totalDownloads.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Reproduções (Sessão/Local)</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
                {totalPlays.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Visitas Registadas</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
                {visitCount.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#191919] border border-white/10">
              <p className="text-xs text-[#A1A1A1]">Anúncios Activos</p>
              <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
                {adBanners.filter((b) => b.active).length}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#191919] border border-white/10 text-xs text-[#A1A1A1]">
            Nota de transparência: Os contadores de downloads, reproduções e visitas iniciam a zero e reflectem exclusivamente acções registadas na plataforma. Para métricas globais em produção na Vercel, configure <code className="text-white">VITE_GA_MEASUREMENT_ID</code>.
          </div>
        </div>
      )}

      {/* TAB 2: ASSINATURA SONORA */}
      {activeTab === 'signature' && (
        <div className="space-y-6">
          {/* Intro Management */}
          <section className="rounded-3xl bg-[#191919] border border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#FFD600]">Ficheiro Oficial da Marca</p>
                <h2 className="font-display text-lg font-bold text-white">
                  Intro Oficial NIL-SON MUSIC
                </h2>
                <p className="text-xs text-[#A1A1A1] mt-0.5">
                  {introStatus?.available
                    ? `Activo (${introStatus.duration.toFixed(2)}s · ${(introStatus.size / 1024).toFixed(1)} KB · Origem: ${
                        introStatus.source === 'dropbox_official' ? 'Dropbox Oficial' : 'Carregamento Manual'
                      })`
                    : 'Intro não localizado no servidor — carregue o M4A manualmente ou sincronize do Dropbox.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {introStatus?.available && (
                  <button
                    type="button"
                    onClick={() => togglePreviewAudio(apiUrl(introStatus.url))}
                    className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                  >
                    {previewPlayingUrl === apiUrl(introStatus.url) ? (
                      <>
                        <Pause className="w-4 h-4 fill-[#101010]" />
                        <span>Pausar Intro</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-[#101010]" />
                        <span>Ouvir Intro Actual</span>
                      </>
                    )}
                  </button>
                )}

                <label className="h-10 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#FFD600]" />
                  <span>{isIntroLoading ? 'A carregar...' : 'Substituir Intro (M4A)'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadIntro(f);
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleFetchDropboxIntro}
                  disabled={isIntroLoading}
                  className="h-10 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4 text-[#FFD600]" />
                  <span>Sincronizar Dropbox Oficial</span>
                </button>
              </div>
            </div>
          </section>

          {/* Waveform Analyzer & 2-Point Mixer */}
          <section className="rounded-3xl bg-[#191919] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Processamento Automático FFmpeg (2 Inserções Inteligentes)
                </h2>
                <p className="text-xs text-[#A1A1A1]">
                  Analisa energia RMS, localiza 2 zonas instrumentais de baixa intensidade, mistura com transição suave e valida o MP3 final.
                </p>
              </div>
              {processingStateLabel && (
                <span className="px-3 py-1.5 rounded-xl bg-[#202020] border border-[#FFD600]/40 text-xs font-semibold text-[#FFD600]">
                  Estado: {processingStateLabel}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Seleccionar Faixa do Catálogo
                </label>
                <select
                  value={selectedJobTrackId}
                  onChange={(e) => setSelectedJobTrackId(e.target.value)}
                  className="w-full h-11 bg-[#101010] border border-white/10 focus:border-[#FFD600] rounded-xl px-3 text-xs text-white outline-none"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#191919]">
                      {t.artist} — {t.title} ({t.signatureStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Ou Carregar Novo Ficheiro de Áudio
                </label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setCustomAudioFile(e.target.files?.[0] || null)}
                  className="w-full h-11 bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#A1A1A1]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#FFD600]" />
                    Volume do Intro
                  </span>
                  <span className="font-mono-tabular text-[#FFD600]">
                    {Math.round(introVolume * 100)}%
                  </span>
                </label>
                <input
                  type="range"
                  min="0.3"
                  max="1.4"
                  step="0.05"
                  value={introVolume}
                  onChange={(e) => setIntroVolume(parseFloat(e.target.value))}
                  className="w-full h-2 mt-3 bg-white/15 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Ponto Manual 1 (segundos, opcional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={manualP1}
                  onChange={(e) => setManualP1(e.target.value)}
                  placeholder="Automático via RMS"
                  className="w-full h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Ponto Manual 2 (segundos, opcional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={manualP2}
                  onChange={(e) => setManualP2(e.target.value)}
                  placeholder="Automático via RMS"
                  className="w-full h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRunSignatureProcessing(false)}
                  className="flex-1 h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs hover:brightness-105"
                >
                  Analisar e Assinar (FFmpeg)
                </button>
                <button
                  type="button"
                  onClick={() => handleRunSignatureProcessing(true)}
                  className="h-10 px-3.5 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white"
                  title="Forçar reprocessamento"
                >
                  Reprocessar
                </button>
              </div>
            </div>

            {/* Active Job Waveform & A/B Inspection */}
            {activeJob && (
              <div className="p-5 rounded-2xl bg-[#101010] border border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">
                      {activeJob.trackTitle} — {activeJob.artistName}
                    </p>
                    <p className="text-xs text-[#A1A1A1] font-mono-tabular">
                      Estado: <strong className="text-[#FFD600]">{activeJob.state}</strong> · Duração:{' '}
                      {activeJob.trackDurationSec.toFixed(1)}s · Pontos:{' '}
                      {activeJob.point1Sec !== null && activeJob.point2Sec !== null
                        ? `${activeJob.point1Sec}s e ${activeJob.point2Sec}s`
                        : 'Revisão manual necessária'}
                    </p>
                  </div>

                  {activeJob.approvedForPublish ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Aprovado para Publicação
                    </span>
                  ) : (
                    activeJob.state === 'Concluído' && (
                      <button
                        type="button"
                        onClick={() => handleApproveJob(activeJob.trackId)}
                        className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                      >
                        Aprovar Versão Assinada
                      </button>
                    )
                  )}
                </div>

                {activeJob.manualReviewReason && (
                  <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-700/50 text-xs text-amber-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>{activeJob.manualReviewReason}</span>
                  </div>
                )}

                {/* Real 64-bar RMS Waveform with Signature Insertion Markers */}
                {activeJob.waveformBars.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="relative h-20 flex items-end gap-0.5 bg-[#191919] rounded-xl p-2 border border-white/5">
                      {activeJob.waveformBars.map((val, idx) => {
                        const barSec = (idx / activeJob.waveformBars.length) * activeJob.trackDurationSec;
                        const isMarker1 =
                          activeJob.point1Sec !== null &&
                          Math.abs(barSec - activeJob.point1Sec) < activeJob.trackDurationSec / 40;
                        const isMarker2 =
                          activeJob.point2Sec !== null &&
                          Math.abs(barSec - activeJob.point2Sec) < activeJob.trackDurationSec / 40;
                        const isMarked = isMarker1 || isMarker2;
                        return (
                          <div
                            key={idx}
                            title={`${barSec.toFixed(1)}s · Energia RMS ${Math.round(val * 100)}%`}
                            style={{ height: `${Math.max(10, Math.round(val * 100))}%` }}
                            className={`flex-1 rounded-sm ${
                              isMarked ? 'bg-[#FFD600]' : 'bg-white/30'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[#A1A1A1]">
                      Barras amarelas indicam os dois pontos de menor energia RMS onde a assinatura oficial NIL-SON MUSIC foi incorporada.
                    </p>
                  </div>
                )}

                {/* Original vs Signed A/B Player */}
                <div className="flex flex-wrap items-center gap-3">
                  {activeJob.originalUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        togglePreviewAudio(`${apiUrl(activeJob.originalUrl!)}?token=${encodeURIComponent(adminToken)}`)
                      }
                      className="h-9 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 text-white" />
                      <span>Ouvir Versão Original</span>
                    </button>
                  )}
                  {activeJob.signedUrl && (
                    <button
                      type="button"
                      onClick={() => togglePreviewAudio(apiUrl(activeJob.signedUrl!))}
                      className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#101010]" />
                      <span>Ouvir Versão Assinada (MP3 Final)</span>
                    </button>
                  )}
                </div>

                {/* History Log */}
                {activeJob.history.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-1 max-h-36 overflow-y-auto text-[11px] text-[#A1A1A1]">
                    {activeJob.history.map((h, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span>
                          <strong className="text-white">{h.state}:</strong> {h.detail}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {new Date(h.timestamp).toLocaleTimeString('pt-PT')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: MÚSICAS */}
      {activeTab === 'tracks' && (
        <div className="space-y-6">
          <form
            onSubmit={handlePublishTrackWithSignature}
            className="rounded-3xl bg-[#191919] border border-white/10 p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#FFD600]" />
              <span>Adicionar Música (Com Assinatura Sonora Obrigatória)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newTrackTitle}
                onChange={(e) => setNewTrackTitle(e.target.value)}
                placeholder="Título da música *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
              />
              <input
                type="text"
                required
                value={newTrackArtist}
                onChange={(e) => setNewTrackArtist(e.target.value)}
                placeholder="Nome artístico *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
              />
              <select
                value={newTrackGenre}
                onChange={(e) => setNewTrackGenre(e.target.value)}
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.name} className="bg-[#191919]">
                    {g.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newTrackProducer}
                onChange={(e) => setNewTrackProducer(e.target.value)}
                placeholder="Produtor (opcional)"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-[#FFD600]"
              />
            </div>

            <textarea
              rows={2}
              value={newTrackDesc}
              onChange={(e) => setNewTrackDesc(e.target.value)}
              placeholder="Descrição da faixa..."
              className="w-full bg-[#101010] border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-[#FFD600] resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="p-3 rounded-xl bg-[#101010] border border-dashed border-white/20 cursor-pointer">
                <span className="text-white font-semibold block">Ficheiro de Áudio *</span>
                <span className="text-[#A1A1A1]">{newTrackAudio ? newTrackAudio.name : 'Escolher áudio MP3/M4A/WAV'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setNewTrackAudio(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              <label className="p-3 rounded-xl bg-[#101010] border border-dashed border-white/20 cursor-pointer">
                <span className="text-white font-semibold block">Capa (Opcional)</span>
                <span className="text-[#A1A1A1]">{newTrackCover ? newTrackCover.name : 'Escolher imagem JPG/PNG'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewTrackCover(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={isAddingTrack}
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs disabled:opacity-60"
            >
              {isAddingTrack ? 'A analisar e assinar via FFmpeg...' : 'Processar Assinatura e Publicar'}
            </button>
          </form>

          {/* Existing Tracks Table */}
          <div className="rounded-3xl bg-[#191919] border border-white/10 p-4 space-y-2">
            {tracks.map((track) => {
              const isThisPlaying = isPlaying && currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#202020] border border-white/5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                      <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {track.title} {track.isDemo ? '· [Demo]' : ''}
                      </p>
                      <p className="text-xs text-[#A1A1A1] truncate">
                        {track.artist} · {track.genre} · Assinatura: {track.signatureStatus}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayToggle(track)}
                      className="h-9 px-3 rounded-xl bg-[#191919] text-xs text-white flex items-center gap-1"
                    >
                      {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isThisPlaying ? 'Pausar' : 'Ouvir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJobTrackId(track.id);
                        setActiveTab('signature');
                      }}
                      className="h-9 px-3 rounded-xl bg-[#191919] border border-white/10 text-xs text-[#FFD600]"
                    >
                      Assinatura
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetFeaturedTrack(track.id)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        track.isPromoted
                          ? 'bg-[#FFD600] text-[#101010]'
                          : 'bg-[#191919] text-[#A1A1A1] hover:text-white'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{track.isPromoted ? 'Destaque' : 'Destacar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTrack(track.id)}
                      aria-label="Eliminar faixa"
                      className="h-9 w-9 rounded-xl bg-red-950/50 text-red-300 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SUBMISSÕES */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          {pendingSubmissions.filter((s) => s.status === 'pending').length === 0 &&
          serverSubmissions.length === 0 ? (
            <div className="rounded-3xl bg-[#191919] border border-white/10 p-10 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#FFD600] mx-auto" />
              <p className="text-sm font-semibold text-white">Sem submissões pendentes</p>
              <p className="text-xs text-[#A1A1A1]">
                Novos envios recebidos através do formulário "Enviar Música" aparecerão aqui.
              </p>
            </div>
          ) : (
            pendingSubmissions
              .filter((s) => s.status === 'pending')
              .map((sub) => {
                const jobForSub = jobs.find((j) => j.trackId === sub.track.id);
                const isValidated =
                  jobForSub?.state === 'Concluído' && Boolean(jobForSub.signedUrl);

                return (
                  <div
                    key={sub.id}
                    className="rounded-3xl bg-[#191919] border border-white/10 p-5 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                          <CoverArt src={sub.track.coverUrl} alt={sub.track.title} rounded="rounded-xl" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-[#FFD600] font-semibold">
                            {sub.track.genre} · WhatsApp: {sub.submittedBy.whatsapp}
                          </p>
                          <h3 className="text-base font-bold text-white truncate">{sub.track.title}</h3>
                          <p className="text-xs text-[#A1A1A1]">
                            Artista: {sub.track.artist} · Submetido em{' '}
                            {new Date(sub.submittedAt).toLocaleDateString('pt-PT')}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPlayToggle(sub.track)}
                          className="h-9 px-3 rounded-xl bg-[#202020] text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 text-[#FFD600]" />
                          <span>Ouvir</span>
                        </button>

                        <a
                          href={`https://wa.me/${sub.submittedBy.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3 rounded-xl bg-[#202020] text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#FFD600]" />
                          <span>WhatsApp</span>
                        </a>

                        {!isValidated ? (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const job = await processAudioSignature({
                                  token: adminToken,
                                  trackId: sub.track.id,
                                  trackTitle: sub.track.title,
                                  artistName: sub.track.artist,
                                  introVolume,
                                });
                                setJobs((prev) => [job, ...prev]);
                                if (job.state === 'Concluído') {
                                  onShowToast('Assinatura incorporada! Já pode aprovar e publicar.');
                                } else {
                                  onShowToast(`Estado: ${job.state}`);
                                }
                              } catch (err: any) {
                                onShowToast(
                                  err?.message ||
                                    'Anexe o áudio na aba Assinatura Sonora para incorporar as 2 assinaturas.'
                                );
                                setActiveTab('signature');
                              }
                            }}
                            className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                          >
                            Aplicar Assinatura Sonora
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onApproveSubmission(sub, jobForSub)}
                            className="h-9 px-4 rounded-xl bg-emerald-500 text-[#101010] font-semibold text-xs"
                          >
                            Aprovar e Publicar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setRejectingId(sub.id)}
                          className="h-9 px-3 rounded-xl bg-red-950/60 text-red-200 text-xs font-semibold"
                        >
                          Recusar
                        </button>
                      </div>
                    </div>

                    {rejectingId === sub.id && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Motivo da recusa..."
                          className="flex-1 h-9 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onRejectSubmission(sub.id, rejectReason);
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="h-9 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
                        >
                          Confirmar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* TAB 5: ARTISTAS & GÉNEROS */}
      {activeTab === 'artists' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newArtistName.trim()) return;
              const slug = newArtistName
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-');
              onAddArtist({
                id: `artist-${Date.now().toString(36)}`,
                slug,
                name: newArtistName.trim(),
                avatarUrl: defaultCover,
                coverUrl: defaultCover,
                monthlyListeners: 0,
                totalDownloads: 0,
                totalPlays: 0,
                bio: newArtistBio.trim() || 'Artista em destaque na NIL-SON MUSIC.',
                verified: true,
                genres: [newArtistGenre],
                socialLinks: newArtistInsta ? { instagram: newArtistInsta } : undefined,
              });
              setNewArtistName('');
              setNewArtistBio('');
              setNewArtistInsta('');
              onShowToast('Artista adicionado ao catálogo!');
            }}
            className="rounded-3xl bg-[#191919] border border-white/10 p-5 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">Novo Perfil de Artista</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newArtistName}
                onChange={(e) => setNewArtistName(e.target.value)}
                placeholder="Nome artístico *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
              <select
                value={newArtistGenre}
                onChange={(e) => setNewArtistGenre(e.target.value)}
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.name} className="bg-[#191919]">
                    {g.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newArtistInsta}
                onChange={(e) => setNewArtistInsta(e.target.value)}
                placeholder="Link Instagram (opcional)"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={newArtistBio}
              onChange={(e) => setNewArtistBio(e.target.value)}
              placeholder="Biografia curta do artista..."
              className="w-full bg-[#101010] border border-white/10 rounded-xl p-3 text-xs text-white outline-none resize-none"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
            >
              Guardar Artista
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {artists.map((a) => (
              <div key={a.id} className="p-3 rounded-2xl bg-[#191919] border border-white/10 text-center">
                <div className="w-16 h-16 rounded-full overflow-hidden mx-auto mb-2">
                  <CoverArt src={a.avatarUrl} alt={a.name} rounded="rounded-full" />
                </div>
                <p className="text-xs font-bold text-white truncate">{a.name}</p>
                <p className="text-[11px] text-[#A1A1A1]">{a.genres[0]}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: BLOG */}
      {activeTab === 'blog' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newArtTitle.trim() || !newArtContent.trim()) return;
              const slug = newArtTitle
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-');
              onAddArticle({
                id: `art-${Date.now().toString(36)}`,
                slug,
                title: newArtTitle.trim(),
                excerpt:
                  newArtExcerpt.trim() ||
                  newArtContent.trim().slice(0, 140) + '...',
                content: newArtContent
                  .split('\n')
                  .map((p) => p.trim())
                  .filter(Boolean),
                imageUrl: defaultCover,
                author: adminName || 'Redacção NIL-SON MUSIC',
                category: newArtCategory,
                publishedAt: new Date().toISOString().slice(0, 10),
                readTime: '3 min',
                tags: newArtTags
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
              });
              setNewArtTitle('');
              setNewArtExcerpt('');
              setNewArtContent('');
              setNewArtTags('');
              onShowToast('Artigo publicado no blog!');
            }}
            className="rounded-3xl bg-[#191919] border border-white/10 p-5 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">Publicar Artigo no Blog</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newArtTitle}
                onChange={(e) => setNewArtTitle(e.target.value)}
                placeholder="Título do artigo *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
              <select
                value={newArtCategory}
                onChange={(e) => setNewArtCategory(e.target.value as BlogCategory)}
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-[#191919]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={newArtExcerpt}
              onChange={(e) => setNewArtExcerpt(e.target.value)}
              placeholder="Resumo do artigo"
              className="w-full h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
            />
            <textarea
              rows={4}
              required
              value={newArtContent}
              onChange={(e) => setNewArtContent(e.target.value)}
              placeholder="Conteúdo completo do artigo (separe parágrafos com Enter)..."
              className="w-full bg-[#101010] border border-white/10 rounded-xl p-3 text-xs text-white outline-none resize-none"
            />
            <input
              type="text"
              value={newArtTags}
              onChange={(e) => setNewArtTags(e.target.value)}
              placeholder="Etiquetas separadas por vírgula (ex: Afro House, Luanda)"
              className="w-full h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
            >
              Publicar Artigo
            </button>
          </form>

          <div className="space-y-2">
            {articles.map((art) => (
              <div
                key={art.id}
                className="p-4 rounded-2xl bg-[#191919] border border-white/10 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#FFD600]">
                    {art.category} · {art.publishedAt} {art.isDemo ? '· [Demo]' : ''}
                  </p>
                  <p className="text-sm font-bold text-white truncate">{art.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteArticle(art.id)}
                  aria-label="Eliminar artigo"
                  className="h-9 w-9 rounded-xl bg-red-950/50 text-red-300 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: ANÚNCIOS & SEO */}
      {activeTab === 'ads' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newAdAdvertiser.trim() || !newAdHeadline.trim()) return;
              onUpsertAdBanner({
                id: `ad-${Date.now().toString(36)}`,
                placement: newAdPlacement,
                advertiserName: newAdAdvertiser.trim(),
                headline: newAdHeadline.trim(),
                targetUrl: newAdUrl.trim() || '/enviar-musica',
                startDate: new Date().toISOString().slice(0, 10),
                endDate: '2027-12-31',
                active: true,
                ctaText: newAdCta.trim() || 'Ver Mais',
              });
              setNewAdAdvertiser('');
              setNewAdHeadline('');
              onShowToast('Espaço publicitário criado!');
            }}
            className="rounded-3xl bg-[#191919] border border-white/10 p-5 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">Novo Anúncio / Patrocínio</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newAdPlacement}
                onChange={(e) => setNewAdPlacement(e.target.value as AdPlacement)}
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              >
                {AD_PLACEMENTS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#191919]">
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newAdAdvertiser}
                onChange={(e) => setNewAdAdvertiser(e.target.value)}
                placeholder="Nome do anunciante *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
              <input
                type="text"
                value={newAdCta}
                onChange={(e) => setNewAdCta(e.target.value)}
                placeholder="Texto do botão (ex: Saber Mais)"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newAdHeadline}
                onChange={(e) => setNewAdHeadline(e.target.value)}
                placeholder="Mensagem da campanha *"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
              <input
                type="text"
                value={newAdUrl}
                onChange={(e) => setNewAdUrl(e.target.value)}
                placeholder="URL de destino (ex: /enviar-musica ou https://...)"
                className="h-10 bg-[#101010] border border-white/10 rounded-xl px-3 text-xs text-white outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
            >
              Guardar Anúncio
            </button>
          </form>

          {/* Existing Ads */}
          <div className="space-y-2">
            {adBanners.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-[#191919] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#FFD600]">
                    {b.placement} · {b.advertiserName}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">{b.headline}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpsertAdBanner({ ...b, active: !b.active })}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                      b.active ? 'bg-[#FFD600] text-[#101010]' : 'bg-[#202020] text-[#A1A1A1]'
                    }`}
                  >
                    {b.active ? 'Activo' : 'Inactivo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAdBanner(b.id)}
                    aria-label="Eliminar anúncio"
                    className="h-8 w-8 rounded-lg bg-red-950/50 text-red-300 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Integrations & SEO Config Status */}
          <div className="rounded-3xl bg-[#191919] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-white">
              Estado de Integrações (Variáveis de Ambiente Vercel)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#101010] flex items-center justify-between">
                <span className="text-[#A1A1A1]">Worker FFmpeg Externo (VITE_AUDIO_WORKER_URL)</span>
                <span className={envFlags.workerUrl ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                  {envFlags.workerUrl ? 'Configurado' : 'Modo Local'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#101010] flex items-center justify-between">
                <span className="text-[#A1A1A1]">Google Analytics 4 (VITE_GA_MEASUREMENT_ID)</span>
                <span className={envFlags.ga4 ? 'text-emerald-400 font-semibold' : 'text-[#A1A1A1]'}>
                  {envFlags.ga4 ? 'Configurado' : 'Pendente'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#101010] flex items-center justify-between">
                <span className="text-[#A1A1A1]">Google AdSense (VITE_ADSENSE_CLIENT_ID)</span>
                <span className={envFlags.adsense ? 'text-emerald-400 font-semibold' : 'text-[#A1A1A1]'}>
                  {envFlags.adsense ? 'Configurado' : 'Pendente'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#101010] flex items-center justify-between">
                <span className="text-[#A1A1A1]">Search Console (VITE_GOOGLE_SITE_VERIFICATION)</span>
                <span className={envFlags.gsc ? 'text-emerald-400 font-semibold' : 'text-[#A1A1A1]'}>
                  {envFlags.gsc ? 'Configurado' : 'Pendente'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#A1A1A1] pt-1">
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#FFD600] inline-flex items-center gap-1">
                <span>/sitemap.xml</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#FFD600] inline-flex items-center gap-1">
                <span>/robots.txt</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
