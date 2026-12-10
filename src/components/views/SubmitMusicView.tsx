import React, { useState } from 'react';
import { Upload, CheckCircle2, ShieldCheck, Music, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { PendingSubmission, Track, UserSession } from '../../types';
import { submitPublicTrackForm, submitTrackViaDropboxPipeline } from '../../services/api';
import { savePendingSubmissionToFirebase } from '../../services/firebase';
import defaultCover from '../../assets/images/cover_nilo_vibe_1796017081553.jpg';

const GENRES = [
  'Rap',
  'Trap',
  'Kuduro',
  'Afro House',
  'Amapiano',
  'Kizomba',
  'Semba',
  'R&B',
  'Gospel',
  'Outros',
];

interface SubmitMusicViewProps {
  userSession: UserSession | null;
  onSubmissionCreated: (submission: PendingSubmission) => void;
  onShowToast: (msg: string) => void;
}

export const SubmitMusicView: React.FC<SubmitMusicViewProps> = ({
  userSession,
  onSubmissionCreated,
  onShowToast,
}) => {
  const [artistName, setArtistName] = useState(userSession?.name || '');
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Afro House');
  const [producer, setProducer] = useState('');
  const [whatsapp, setWhatsapp] = useState(userSession?.whatsapp || '');
  const [email, setEmail] = useState(userSession?.email || '');
  const [socialLink, setSocialLink] = useState(userSession?.socialLink || '');
  const [description, setDescription] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [authorized, setAuthorized] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedDone, setSubmittedDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!artistName.trim() || !title.trim() || !whatsapp.trim()) {
      setErrorMsg('Preencha o Nome Artístico, Título da Música e WhatsApp.');
      return;
    }
    if (!audioFile) {
      setErrorMsg('Anexe o ficheiro de áudio (MP3, M4A ou WAV) para análise e assinatura sonora.');
      return;
    }
    if (!authorized) {
      setErrorMsg('Confirme a autorização de divulgação e aplicação da assinatura sonora Nil-Son Music.');
      return;
    }

    const allowedAudioExts = ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac'];
    const audioExt = audioFile.name.includes('.') ? `.${audioFile.name.split('.').pop()!.toLowerCase()}` : '';
    if (!allowedAudioExts.includes(audioExt)) {
      setErrorMsg('Formato de áudio inválido. Utilize MP3, M4A, WAV, AAC, OGG ou FLAC.');
      return;
    }
    if (audioFile.size < 1024 || audioFile.size > 40 * 1024 * 1024) {
      setErrorMsg('O ficheiro de áudio deve ter entre 1 KB e 40 MB.');
      return;
    }
    if (coverFile) {
      const allowedImageExts = ['.jpg', '.jpeg', '.png', '.webp'];
      const coverExt = coverFile.name.includes('.') ? `.${coverFile.name.split('.').pop()!.toLowerCase()}` : '';
      if (!allowedImageExts.includes(coverExt)) {
        setErrorMsg('Formato de capa inválido. Utilize JPG, PNG ou WEBP.');
        return;
      }
      if (coverFile.size > 5 * 1024 * 1024) {
        setErrorMsg('A imagem de capa excede o limite máximo de 5 MB.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('artistName', artistName.trim());
      fd.append('title', title.trim());
      fd.append('genre', genre);
      fd.append('producer', producer.trim());
      fd.append('whatsapp', whatsapp.trim());
      fd.append('email', email.trim());
      fd.append('socialLink', socialLink.trim());
      fd.append('description', description.trim());
      fd.append('authorized', 'true');
      fd.append('audio', audioFile);
      if (coverFile) fd.append('cover', coverFile);

      let trackId = `trk_${Date.now().toString(36)}`;
      let subId = `sub_${Date.now().toString(36)}`;
      let serverCoverUrl = '';
      let durationSec = 180;
      let filesize = `${(audioFile.size / (1024 * 1024)).toFixed(1)} MB`;

      const hasExternalWorker = Boolean(((import.meta as any).env?.VITE_AUDIO_WORKER_URL || '').trim());

      if (!hasExternalWorker) {
        try {
          const dropboxRes = await submitTrackViaDropboxPipeline({
            artistName: artistName.trim(),
            title: title.trim(),
            genre,
            producer: producer.trim(),
            whatsapp: whatsapp.trim(),
            email: email.trim(),
            socialLink: socialLink.trim(),
            description: description.trim(),
            audioFile,
            coverFile,
            durationSec,
          });
          if (dropboxRes?.submission) {
            trackId = dropboxRes.submission.trackId || trackId;
            subId = dropboxRes.submission.id || subId;
            filesize = dropboxRes.submission.filesize || filesize;
          }
        } catch (dbxErr: any) {
          if (dbxErr?.status === 503 || dbxErr?.code === 'DROPBOX_NOT_CONFIGURED') {
            try {
              const res = await submitPublicTrackForm(fd);
              if (res?.submission) {
                trackId = res.submission.trackId || trackId;
                subId = res.submission.id || subId;
                serverCoverUrl = res.submission.coverUrl || '';
                durationSec = res.submission.durationSec || durationSec;
                filesize = res.submission.filesize || filesize;
              }
            } catch {
              // Static Vercel fallback when neither Dropbox nor worker is configured
            }
          } else {
            throw dbxErr;
          }
        }
      } else {
        try {
          const res = await submitPublicTrackForm(fd);
          if (res?.submission) {
            trackId = res.submission.trackId || trackId;
            subId = res.submission.id || subId;
            serverCoverUrl = res.submission.coverUrl || '';
            durationSec = res.submission.durationSec || durationSec;
            filesize = res.submission.filesize || filesize;
          }
        } catch {
          // Worker fallback
        }
      }

      const localCoverPreview = serverCoverUrl || (coverFile ? URL.createObjectURL(coverFile) : defaultCover);
      const localAudioPreview = URL.createObjectURL(audioFile);

      const mins = Math.floor(durationSec / 60);
      const secs = Math.floor(durationSec % 60);
      const slug = `${artistName}-${title}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const pendingTrack: Track = {
        id: trackId,
        slug: slug || trackId,
        title: title.trim(),
        artist: artistName.trim(),
        producer: producer.trim() || undefined,
        album: 'Single Submetido',
        duration: durationSec,
        durationFormatted: `${mins}:${secs < 10 ? '0' : ''}${secs}`,
        audioUrl: localAudioPreview,
        originalAudioUrl: localAudioPreview,
        coverUrl: localCoverPreview,
        downloadsCount: 0,
        playsCount: 0,
        releaseDate: new Date().toISOString().slice(0, 10),
        genre,
        description: description.trim() || undefined,
        publicationStatus: 'pending',
        signatureStatus: 'Aguardando',
        filesize,
        bitrate: 'MP3',
      };

      const submission: PendingSubmission = {
        id: subId,
        track: pendingTrack,
        submittedBy: {
          name: artistName.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim() || undefined,
          socialLink: socialLink.trim() || undefined,
        },
        authorizationConfirmed: true,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      };

      savePendingSubmissionToFirebase(submission).catch(() => {});
      onSubmissionCreated(submission);
      setSubmittedDone(true);
      onShowToast('Música enviada para revisão da equipa NIL-SON MUSIC!');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao submeter a música. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedDone) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl p-8 text-center space-y-4 shadow-xs dark:shadow-none">
          <div className="w-14 h-14 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#121212] dark:text-white">
            Submissão Recebida
          </h1>
          <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed max-w-lg mx-auto">
            A tua faixa foi encaminhada para o Painel Administrativo da NIL-SON MUSIC. Antes da publicação pública, o áudio receberá automaticamente as duas inserções da Assinatura Sonora Oficial da plataforma.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setTitle('');
                setDescription('');
                setAudioFile(null);
                setCoverFile(null);
                setAuthorized(false);
                setSubmittedDone(false);
              }}
              className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-sm"
            >
              Enviar Outra Música
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Divulgação Oficial</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
          Enviar Música
        </h1>
        <p className="text-xs sm:text-sm text-[#575757] dark:text-[#A1A1A1]">
          Submete o teu lançamento para avaliação editorial, aplicação da Assinatura Sonora NIL-SON MUSIC e publicação na plataforma.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 flex items-start gap-3 text-xs text-[#575757] dark:text-[#A1A1A1] shadow-xs dark:shadow-none">
        <ShieldCheck className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0 mt-0.5" />
        <p>
          Todas as músicas aprovadas passam por análise automática da forma de onda e recebem duas inserções oficiais da assinatura sonora Nil-Son Music antes da disponibilização pública para download.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl p-5 sm:p-8 space-y-5 shadow-xs dark:shadow-none"
      >
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              Nome Artístico *
            </label>
            <input
              type="text"
              required
              value={artistName}
              onChange={(e) => setArtistName(e.target.value)}
              placeholder="Ex: Nilo Vibe"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              Título da Música *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: No Meu Caminho"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              Género Musical *
            </label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
            >
              {GENRES.map((g) => (
                <option key={g} value={g} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              Produtor
            </label>
            <input
              type="text"
              value={producer}
              onChange={(e) => setProducer(e.target.value)}
              placeholder="Nome do produtor / beatmaker"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              WhatsApp *
            </label>
            <input
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+244 9XX XXX XXX"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="artista@email.com"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
            Redes Sociais (Instagram / YouTube / Spotify)
          </label>
          <input
            type="text"
            value={socialLink}
            onChange={(e) => setSocialLink(e.target.value)}
            placeholder="https://instagram.com/..."
            className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
            Descrição
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Conte um pouco sobre o lançamento, inspirações ou créditos..."
            className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl p-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#FFD600] cursor-pointer transition-colors">
            <div className="flex items-center gap-3">
              <ImageIcon className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#121212] dark:text-white">Upload Capa (JPG/PNG)</p>
                <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">
                  {coverFile ? coverFile.name : 'Seleccionar imagem da capa'}
                </p>
              </div>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>

          <label className="block p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#FFD600] cursor-pointer transition-colors">
            <div className="flex items-center gap-3">
              <Music className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#121212] dark:text-white">
                  Upload Áudio (MP3/WAV/M4A) *
                </p>
                <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">
                  {audioFile ? audioFile.name : 'Seleccionar ficheiro de áudio'}
                </p>
              </div>
            </div>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
        </div>

        <label className="flex items-start gap-3 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#FFD600]"
          />
          <span>
            Autorizo a NIL-SON MUSIC a divulgar esta música na plataforma e incorporar a assinatura sonora oficial NIL-SON MUSIC na versão pública de download.
          </span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
        >
          <Upload className="w-4 h-4" />
          <span>{isSubmitting ? 'A enviar faixa...' : 'Submeter Música para Revisão'}</span>
        </button>
      </form>
    </div>
  );
};
