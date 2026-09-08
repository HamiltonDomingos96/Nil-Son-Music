import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  Music, 
  Sparkles, 
  Image as ImageIcon, 
  CheckCircle, 
  ArrowRight,
  Radio,
  FileAudio,
  AlertTriangle,
  Send,
  ShieldCheck,
  Phone
} from 'lucide-react';
import { Track, UserSession, PendingSubmission } from '../types';
import { savePendingSubmissionToFirebase, submitPromotionToFirebase, notifyWhatsAppSupport } from '../services/firebase';

interface PromoteTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitPendingTrack: (submission: PendingSubmission) => void;
  onDirectPublishTrack?: (newTrack: Track) => void;
  onShowToast: (msg: string) => void;
  userSession?: UserSession | null;
  onOpenAuthModal?: (mode?: 'login' | 'register', role?: any) => void;
}

export const PromoteTrackModal: React.FC<PromoteTrackModalProps> = ({
  isOpen,
  onClose,
  onSubmitPendingTrack,
  onDirectPublishTrack,
  onShowToast,
  userSession,
  onOpenAuthModal
}) => {
  const isAdmin = userSession?.role === 'admin' || userSession?.isAdmin;

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState(userSession ? userSession.name : '');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState(userSession?.genre || 'Rap');
  const [tagline, setTagline] = useState('Novo single promocional disponível para download gratuito');
  const [contactWhatsapp, setContactWhatsapp] = useState(userSession?.whatsapp || '');
  const [socialLink, setSocialLink] = useState(userSession?.socialLink || '');
  const [coverUrl, setCoverUrl] = useState('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState('https://cdn.freesound.org/previews/612/612604_5674468-lq.mp3');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const sampleCovers = [
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600&auto=format&fit=crop&q=80'
  ];

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudioFile(file);
      const objectUrl = URL.createObjectURL(file);
      setAudioUrl(objectUrl);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setCoverUrl(objectUrl);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      onShowToast('Preencha o título e o nome do artista.');
      return;
    }

    if (!isAdmin && !contactWhatsapp.trim()) {
      onShowToast('Informe o seu número de WhatsApp para contato da equipe.');
      return;
    }

    setIsSubmitting(true);

    const newTrack: Track = {
      id: `track-sub-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      album: album.trim() || 'Single Promocional',
      duration: 180,
      durationFormatted: '3:00',
      audioUrl: audioUrl,
      coverUrl: coverUrl,
      downloadsCount: Math.floor(Math.random() * 300) + 50,
      playsCount: Math.floor(Math.random() * 1000) + 200,
      releaseDate: 'Novo Lançamento',
      genre: genre,
      isPromoted: true,
      promoTagline: tagline.trim(),
      promoBannerUrl: coverUrl,
      isTrending: true,
      filesize: audioFile ? `${(audioFile.size / (1024 * 1024)).toFixed(1)} MB` : '7.5 MB',
      bitrate: '320 kbps',
      bpm: 125,
      lyrics: [
        'Música submetida pelo artista',
        'Divulgue, compartilhe e baixe gratuitamente!',
        'Nil-Son Apoia Novos Talentos'
      ]
    };

    // SE FOR ADMINISTRADOR: Pode publicar diretamente
    if (isAdmin && onDirectPublishTrack) {
      setTimeout(() => {
        onDirectPublishTrack(newTrack);
        setIsSubmitting(false);
        onShowToast(`Faixa "${newTrack.title}" publicada diretamente no catálogo pelo Administrador! 🚀`);
        onClose();
      }, 500);
      return;
    }

    // SE FOR USUÁRIO / ARTISTA: Não publica diretamente, reencaminha para o WhatsApp de apoio e aguarda aprovação do Administrador
    const submission: PendingSubmission = {
      id: `sub-${Date.now()}`,
      track: newTrack,
      submittedBy: {
        id: userSession?.id || `user-${Date.now()}`,
        name: userSession?.name || artist.trim(),
        role: userSession?.role || 'artist',
        whatsapp: contactWhatsapp.trim(),
        socialLink: socialLink.trim()
      },
      submittedAt: new Date().toISOString(),
      status: 'pending'
    };

    // Sincroniza pedido no Firebase Realtime Database
    savePendingSubmissionToFirebase(submission).catch(console.warn);
    submitPromotionToFirebase(newTrack, userSession).catch(console.warn);

    // Registra na lista local de submissões pendentes
    onSubmitPendingTrack(submission);

    // Constrói mensagem estruturada para o WhatsApp Oficial de Apoio
    const officialSupportNumber = '244948352425';
    const whatsappMsg = 
`🎵 *SOLICITAÇÃO DE LANÇAMENTO DE MÚSICA*
*Nil-Son Music - Portal Oficial*

📋 *DADOS DA MÚSICA:*
• *Título:* ${title.trim()}
• *Artista:* ${artist.trim()}
• *Álbum / Projeto:* ${album.trim() || 'Single Promocional'}
• *Gênero:* ${genre}
• *Frase de Destaque:* ${tagline.trim()}
• *Arquivo de Áudio:* ${audioFile ? audioFile.name : 'Áudio fornecido em alta definição'}
• *Tamanho:* ${audioFile ? `${(audioFile.size / (1024 * 1024)).toFixed(1)} MB` : '320kbps MP3'}

👤 *DADOS DO ARTISTA / REMETENTE:*
• *Nome do Artista:* ${userSession?.name || artist.trim()}
• *WhatsApp para Contato:* ${contactWhatsapp.trim()}
• *Rede Social:* ${socialLink.trim() || 'Não informado'}

----------------------------------------
_Olá equipe de apoio da Nil-Son Music! Acabo de submeter a minha música na plataforma. Aguardo a análise e aprovação do Administrador para publicação oficial no catálogo e feed de novos lançamentos._`;

    // Notificar suporte no WhatsApp em background via Firebase (sem redirecionar o usuário)
    notifyWhatsAppSupport({
      type: 'track_submission',
      senderName: artist.trim(),
      senderPhone: contactWhatsapp.trim(),
      messageText: whatsappMsg,
      targetPhone: officialSupportNumber
    }).catch((err) => console.warn('Aviso notificação WhatsApp:', err));

    setTimeout(() => {
      setIsSubmitting(false);
      onShowToast(`Música submetida com sucesso! O suporte no WhatsApp (+244 948 352 425) foi notificado. A sua faixa está em análise.`);
      onClose();
    }, 600);
  };

  return (
    <div 
      id="modal-promote-overlay"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="modal-promote-container"
        className="bg-[#18110b] border border-[#3d2719] rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl relative my-8 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-[#2a1a11] via-[#382215] to-[#1a110a] border-b border-[#352317] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#e59a38] text-[#120d09] flex items-center justify-center shrink-0">
              {isAdmin ? <ShieldCheck className="w-5 h-5 fill-[#120d09]" /> : <Sparkles className="w-5 h-5 fill-[#120d09]" />}
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-[#fdfaf6] flex items-center gap-2">
                {isAdmin ? 'Publicação Direta de Música' : 'Enviar Música para Análise e Apoio'}
                <span className="text-[10px] bg-[#e59a38] text-[#120d09] font-black px-2 py-0.5 rounded-full uppercase">
                  {isAdmin ? 'Admin' : 'Nil-Son'}
                </span>
              </h2>
              <p className="text-xs text-[#bda998]">
                {isAdmin 
                  ? 'Como administrador oficial, você pode publicar imediatamente no catálogo.'
                  : 'Os dados serão encaminhados para o WhatsApp de apoio oficial para aprovação do Administrador.'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-promote-modal"
            onClick={onClose}
            className="p-2 rounded-full bg-black/40 text-[#bda998] hover:text-[#fdfaf6] hover:bg-black/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Information Banner for Non-Admin */}
          {!isAdmin ? (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-xs text-[#ded0c5]">
              <AlertTriangle className="w-5 h-5 text-[#e59a38] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#e59a38]">
                  Moderação Obrigatória: Apenas o Administrador Pode Publicar
                </p>
                <p className="text-[11px] text-[#bda998] mt-0.5 leading-relaxed">
                  Por segurança e controle de qualidade, os artistas não postam diretamente no ar. Ao submeter, os dados serão encaminhados ao <strong>WhatsApp de apoio (+244 948 352 425)</strong> para que a administração faça a revisão e libere a música no catálogo oficial.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Você está conectado como Administrador: Esta música será publicada imediatamente.</span>
            </div>
          )}

          {/* User connection info if artist */}
          {userSession?.role === 'artist' && !isAdmin && (
            <div className="p-2.5 bg-[#20150e] border border-[#382417] rounded-xl flex items-center justify-between text-xs text-[#ded0c5]">
              <div className="flex items-center gap-2">
                <span>🎤</span>
                <span>Artista: <strong className="text-white">{userSession.name}</strong></span>
              </div>
              <span className="text-[10px] text-[#e59a38] font-bold">Perfil Conectado</span>
            </div>
          )}

          {/* Title & Artist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                Título da Música *
              </label>
              <input
                id="input-promote-title"
                type="text"
                required
                placeholder="Ex: Amor de Luanda"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                Nome do Artista / Grupo *
              </label>
              <input
                id="input-promote-artist"
                type="text"
                required
                placeholder="Ex: Nil-Son"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
              />
            </div>
          </div>

          {/* Album & Genre */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                Álbum / Projeto
              </label>
              <input
                id="input-promote-album"
                type="text"
                placeholder="Ex: Single Oficial 2026"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                Gênero Musical Principal *
              </label>
              <select
                id="select-promote-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] focus:outline-none focus:border-[#e59a38]"
              >
                <option value="Rap/Trap">Rap / Trap</option>
                <option value="Kuduro">Kuduro</option>
                <option value="Kizomba">Kizomba</option>
                <option value="Semba">Semba</option>
                <option value="Afro House">Afro House</option>
                <option value="Afrobeat">Afrobeat</option>
                <option value="R&B">R&B</option>
                <option value="Drill">Drill</option>
                <option value="Amapiano">Amapiano</option>
                <option value="Zouk">Zouk</option>
              </select>
            </div>
          </div>

          {/* WhatsApp de Contato & Rede Social */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                WhatsApp para Contato *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#e59a38] absolute left-3 top-2.5" />
                <input
                  id="input-promote-whatsapp"
                  type="tel"
                  required={!isAdmin}
                  placeholder="Ex: 948 352 425"
                  value={contactWhatsapp}
                  onChange={(e) => setContactWhatsapp(e.target.value)}
                  className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl pl-9 pr-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
                Link de Rede Social / Streaming
              </label>
              <input
                id="input-promote-social"
                type="text"
                placeholder="Ex: instagram.com/artista ou youtube"
                value={socialLink}
                onChange={(e) => setSocialLink(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
              />
            </div>
          </div>

          {/* Promotional Tagline */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
              Frase de Destaque / Descrição
            </label>
            <input
              id="input-promote-tagline"
              type="text"
              placeholder="Ex: Novo hit para tocar em todas as rádios e pistas de dança!"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl px-4 py-2.5 text-xs text-[#fdfaf6] placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
            />
          </div>

          {/* Audio File Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
              Arquivo de Áudio (.mp3, .wav, .flac)
            </label>
            <label className="border-2 border-dashed border-[#3d2719] hover:border-[#e59a38] rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer bg-[#120d09]/50 transition-colors">
              <input 
                id="input-promote-audio-file"
                type="file" 
                accept="audio/*" 
                onChange={handleAudioUpload}
                className="hidden"
              />
              <FileAudio className="w-8 h-8 text-[#e59a38]" />
              <div className="text-center">
                <p className="text-xs font-semibold text-[#ded0c5]">
                  {audioFile ? audioFile.name : 'Clique para selecionar o ficheiro de áudio da música'}
                </p>
                <p className="text-[11px] text-[#8c7464]">
                  {audioFile ? `${(audioFile.size / (1024 * 1024)).toFixed(1)} MB` : 'Ou utilize a trilha de alta definição integrada'}
                </p>
              </div>
            </label>
          </div>

          {/* Cover Artwork Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#bda998] mb-1.5">
              Capa da Música / Álbum
            </label>
            <div className="flex items-center gap-3">
              <img 
                src={coverUrl} 
                alt="Preview" 
                className="w-16 h-16 rounded-lg object-cover border border-[#3d2719] shrink-0"
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  {sampleCovers.map((c, i) => (
                    <img
                      key={i}
                      src={c}
                      alt="Preset"
                      onClick={() => setCoverUrl(c)}
                      className={`w-10 h-10 rounded cursor-pointer object-cover border transition-all ${
                        coverUrl === c ? 'border-[#e59a38] scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#e59a38] hover:underline cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Subir capa do seu computador</span>
                  <input
                    id="input-promote-cover-file"
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              id="btn-submit-promote"
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3.5 ${
                isAdmin 
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-[#120d09]' 
                  : 'bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09]'
              } active:scale-95 font-black text-sm rounded-full flex items-center justify-center gap-2 transition-all shadow-xl`}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmitting ? 'Publicando...' : 'Publicar Diretamente no Catálogo (Admin)'}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {isSubmitting 
                      ? 'Processando...' 
                      : 'Enviar para WhatsApp de Apoio & Análise do Administrador'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            {!isAdmin && (
              <p className="text-[11px] text-center text-[#8c7464] mt-2">
                Redirecionamento direto para wa.me/244948352425 com a ficha da música preenchida.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
