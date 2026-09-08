import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  ArrowDownToLine, 
  CheckCircle2, 
  Flame, 
  Heart, 
  ListPlus, 
  Radio,
  Share2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Volume2,
  SkipBack,
  SkipForward,
  Plus,
  Shuffle,
  Repeat,
  Repeat1
} from 'lucide-react';
import { Track, PlaybackMode } from '../types';

export interface HeroBannerProps {
  tracks?: Track[];
  track?: Track; // Para compatibilidade reversa
  currentTrack?: Track | null;
  isPlaying: boolean;
  isCurrentTrack?: boolean; // Para compatibilidade reversa
  likedTrackIds?: Set<string>;
  isLiked?: boolean; // Para compatibilidade reversa
  playbackMode?: PlaybackMode;
  onCyclePlaybackMode?: () => void;
  onPlayToggle: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  onShare: (track: Track) => void;
  onAddToPlaylist?: (track: Track) => void;
}

// Variantes de animação para transição "deslizar suave"
const slideVariants = {
  enter: (dir: number) => ({
    x: dir >= 0 ? '60%' : '-60%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      x: { type: 'spring', stiffness: 260, damping: 30, mass: 0.8 },
      opacity: { duration: 0.45, ease: 'easeOut' },
    },
  },
  exit: (dir: number) => ({
    x: dir >= 0 ? '-60%' : '60%',
    opacity: 0,
    transition: {
      x: { type: 'spring', stiffness: 260, damping: 30, mass: 0.8 },
      opacity: { duration: 0.3, ease: 'easeIn' },
    },
  }),
};

export const HeroBanner: React.FC<HeroBannerProps> = ({
  tracks,
  track,
  currentTrack,
  isPlaying,
  isCurrentTrack,
  likedTrackIds,
  isLiked,
  playbackMode = 'all',
  onCyclePlaybackMode,
  onPlayToggle,
  onOpenDownloadModal,
  onToggleLike,
  onAddToQueue,
  onShare,
  onAddToPlaylist
}) => {
  // Constrói lista de músicas do carrossel
  const trackList: Track[] = (tracks && tracks.length > 0) 
    ? tracks 
    : (track ? [track] : []);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [localMode, setLocalMode] = useState<PlaybackMode>('all');

  const currentMode = playbackMode || localMode;

  const handleTogglePlaybackMode = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCyclePlaybackMode) {
      onCyclePlaybackMode();
    } else {
      setLocalMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'shuffle' : 'all'));
    }
  };

  // Garante índice válido caso a lista mude
  const activeIndex = trackList.length > 0 
    ? Math.min(Math.max(0, currentIndex), trackList.length - 1)
    : 0;

  const activeTrack = trackList[activeIndex];

  // Música cuja capa deve ilustrar o background desfocado:
  // "O background da aba destaque deve ser a capa da música e desfocada"
  // Prioriza a música atualmente em reprodução ativa ou a música ativa do slide do carrossel
  const activeCoverUrl = (isPlaying && currentTrack?.coverUrl)
    ? currentTrack.coverUrl
    : (activeTrack?.coverUrl || currentTrack?.coverUrl || '');

  const backgroundCoverUrl = activeCoverUrl;
  const isPlayingBackground = Boolean(isPlaying && currentTrack);

  // Identifica se a faixa atualmente ativa no carrossel é a que está tocando
  const isThisPlaying = activeTrack
    ? (currentTrack ? currentTrack.id === activeTrack.id : Boolean(isCurrentTrack)) && isPlaying
    : false;

  // Identifica se a faixa está favoritada
  const isThisLiked = activeTrack
    ? (likedTrackIds ? likedTrackIds.has(activeTrack.id) : Boolean(isLiked))
    : false;

  // Próximo slide com deslizar suave (direção para frente = 1)
  const handleNext = useCallback(() => {
    if (trackList.length <= 1) return;
    setSlideDirection(1);
    setCurrentIndex((prev) => (prev === trackList.length - 1 ? 0 : prev + 1));
  }, [trackList.length]);

  // Slide anterior com deslizar suave (direção para trás = -1)
  const handlePrev = useCallback(() => {
    if (trackList.length <= 1) return;
    setSlideDirection(-1);
    setCurrentIndex((prev) => (prev === 0 ? trackList.length - 1 : prev - 1));
  }, [trackList.length]);

  // Salto direto para um slide com deslizar suave proporcional
  const handleSelectSlide = useCallback((index: number) => {
    setSlideDirection(index >= currentIndex ? 1 : -1);
    setCurrentIndex(index);
  }, [currentIndex]);

  // Rotação automática do carrossel (a cada 6 segundos) com deslizar suave
  useEffect(() => {
    if (trackList.length <= 1) return;
    if (isHovered || isThisPlaying) return;

    const timer = setInterval(() => {
      setSlideDirection(1);
      setCurrentIndex((prev) => (prev + 1) % trackList.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [trackList.length, isHovered, isThisPlaying]);

  // Gestos de toque (swipe no mobile)
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    setTouchStartX(null);
  };

  if (!activeTrack) {
    return null;
  }

  return (
    <section 
      id="hero-promoted-banner"
      className="relative rounded-2xl overflow-hidden bg-[#150d08] border border-[#e59a38]/35 shadow-[0_20px_50px_rgba(0,0,0,0.85)] mb-8 text-[#fdfaf6] transition-all group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="Carrossel de Destaques Nil-Son Music"
    >
      {/* Background: Capa da Música Desfocada */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {backgroundCoverUrl && (
          <img
            key={`bg-cover-${backgroundCoverUrl}`}
            src={backgroundCoverUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover filter blur-2xl scale-125 opacity-80 transition-all duration-700 ease-out"
          />
        )}
        {/* Overlay translúcido inteligente para contraste textual sem apagar as cores da capa */}
        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#120d09]/95 via-[#120d09]/60 to-[#120d09]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120d09]/90 via-transparent to-black/40" />

        {/* Glow dinâmico pulsante enquanto a música estiver a jogar */}
        {isPlayingBackground && (
          <div className="absolute inset-0 bg-[#e59a38]/10 mix-blend-overlay animate-pulse" />
        )}
      </div>

      {/* Barra de Topo do Carrossel: Crachá, Indicador numérico e Controles de Avanço */}
      <div className="relative z-10 px-6 pt-5 md:px-8 md:pt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black uppercase tracking-widest bg-[#e59a38] text-[#120d09] px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md shadow-[#e59a38]/20">
            <Sparkles className="w-3.5 h-3.5 fill-[#120d09]" />
            DESTAQUE NIL-SON
          </span>

          <span className="text-[11px] font-bold uppercase tracking-wider text-[#e59a38] bg-[#e59a38]/15 border border-[#e59a38]/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Flame className="w-3 h-3 text-[#e59a38] fill-[#e59a38]" />
            Carrossel Oficial
          </span>

          {isThisPlaying ? (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-950/70 border border-emerald-500/50 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse shadow-sm">
              <Volume2 className="w-3 h-3" />
              A Tocar Agora
            </span>
          ) : isPlayingBackground && currentTrack ? (
            <span 
              className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 bg-black/60 border border-[#e59a38]/40 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 backdrop-blur-md shadow-sm"
              title={`Capa de fundo desfocada: ${currentTrack.title} - ${currentTrack.artist}`}
            >
              <Disc3 className="w-3 h-3 animate-spin text-[#e59a38]" />
              <span className="hidden sm:inline opacity-75">Background:</span>
              <span className="truncate max-w-[130px]">{currentTrack.title}</span>
            </span>
          ) : null}
        </div>

        {/* Controles de Navegação Anterior / Próximo e Contador de Slides */}
        {trackList.length > 1 && (
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-[#e59a38]/30 rounded-full px-2 py-1">
            <span className="text-xs font-mono font-bold text-[#ded0c5] px-2">
              <span className="text-[#e59a38]">{String(activeIndex + 1).padStart(2, '0')}</span>
              <span className="opacity-50"> / </span>
              <span>{String(trackList.length).padStart(2, '0')}</span>
            </span>

            <button
              id="hero-carousel-prev"
              onClick={handlePrev}
              aria-label="Destaque anterior"
              className="p-1.5 rounded-full hover:bg-[#e59a38] hover:text-[#120d09] text-[#ded0c5] transition-colors"
              title="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              id="hero-carousel-next"
              onClick={handleNext}
              aria-label="Próximo destaque"
              className="p-1.5 rounded-full hover:bg-[#e59a38] hover:text-[#120d09] text-[#ded0c5] transition-colors"
              title="Próximo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Conteúdo Principal com Efeito "Deslizar Suave" */}
      <div className="relative overflow-hidden w-full min-h-[300px] sm:min-h-[280px]">
        <AnimatePresence custom={slideDirection} mode="wait">
          <motion.div 
            key={`slide-${activeTrack.id}`}
            custom={slideDirection}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="relative z-10 px-6 py-6 md:px-8 md:py-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-10 w-full"
          >
            {/* Coluna Esquerda: Informações da Faixa, Tags e Botões de Ação */}
            <div className="flex-1 max-w-2xl">
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-[#ded0c5]">
                <span className="text-[#e59a38] font-bold uppercase tracking-wider">{activeTrack.genre}</span>
                <span>•</span>
                <span>{activeTrack.releaseDate || 'Novo Lançamento'}</span>
                {activeTrack.bpm && (
                  <>
                    <span>•</span>
                    <span className="font-mono">{activeTrack.bpm} BPM</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight mb-3 drop-shadow-md line-clamp-2">
                {activeTrack.title}
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-[#f5ede4]/90 mb-5 max-w-xl font-normal leading-relaxed line-clamp-2">
                {activeTrack.promoTagline || `O lançamento em destaque de ${activeTrack.artist}. Disponível para streaming e download de alta fidelidade no Nil-Son Music.`}
              </p>

              {/* Indicadores de Qualidade e Artista */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold mb-6">
                <span className="flex items-center gap-1.5 bg-black/40 text-[#fdfaf6] border border-[#e59a38]/30 px-3 py-1 rounded-full text-xs backdrop-blur-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#e59a38]" />
                  {activeTrack.artist}
                </span>

                <span className="bg-black/40 text-[#ded0c5] border border-white/10 px-3 py-1 rounded-full text-xs font-mono">
                  {activeTrack.bitrate || '320 kbps'} HD
                </span>
              </div>

              {/* Botões de Ação */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Botão Primário: Ouvir / Pausar */}
                <button
                  id="hero-btn-play"
                  onClick={() => onPlayToggle(activeTrack)}
                  className={`w-full sm:w-auto justify-center font-black text-sm md:text-base px-7 py-3 rounded-full transition-all shadow-xl hover:scale-105 active:scale-95 flex items-center gap-2.5 ${
                    isThisPlaying
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#120d09] shadow-emerald-500/25'
                      : 'bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09] shadow-[#e59a38]/30'
                  }`}
                >
                  {isThisPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-[#120d09]" />
                      <span>Pausar</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-[#120d09] ml-0.5" />
                      <span>Ouvir Agora</span>
                    </>
                  )}
                </button>

                {/* Botão Secundário: Baixar Grátis */}
                <button
                  id="hero-btn-download"
                  onClick={() => onOpenDownloadModal(activeTrack)}
                  className="w-full sm:w-auto justify-center bg-black/40 hover:bg-black/60 text-[#fdfaf6] border border-[#e59a38]/60 hover:border-[#e59a38] font-bold text-sm md:text-base px-6 py-3 rounded-full transition-all flex items-center gap-2 hover:scale-105 active:scale-95 backdrop-blur-sm"
                >
                  <ArrowDownToLine className="w-4 h-4 stroke-[2.5]" />
                  <span>Baixar Grátis</span>
                </button>

                {/* Botão Curtir */}
                <button
                  id="hero-btn-like"
                  onClick={() => onToggleLike(activeTrack.id)}
                  className={`p-3 rounded-full transition-all hover:scale-105 active:scale-95 ${
                    isThisLiked
                      ? 'bg-rose-500/20 border border-rose-500 text-rose-400 shadow-md'
                      : 'bg-black/40 border border-[#e59a38]/30 text-[#ded0c5] hover:text-white hover:bg-black/60'
                  }`}
                  title={isThisLiked ? 'Remover dos favoritos' : 'Curtir música'}
                >
                  <Heart className={`w-4 h-4 ${isThisLiked ? 'fill-rose-500' : ''}`} />
                </button>

                {/* Botão Adicionar à Playlist com símbolo + */}
                {onAddToPlaylist && (
                  <button
                    id="hero-btn-add-playlist"
                    onClick={() => onAddToPlaylist(activeTrack)}
                    className="p-3 rounded-full bg-black/40 border border-[#e59a38]/40 text-[#e59a38] hover:text-white hover:bg-[#e59a38]/20 transition-all hover:scale-105 active:scale-95 flex items-center justify-center"
                    title="Adicionar à playlist (+)"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}

                {/* Botão Adicionar à Fila */}
                <button
                  id="hero-btn-queue"
                  onClick={() => onAddToQueue(activeTrack)}
                  className="p-3 rounded-full bg-black/40 border border-[#e59a38]/30 text-[#ded0c5] hover:text-white hover:bg-black/60 transition-all hover:scale-105 active:scale-95"
                  title="Adicionar à fila"
                >
                  <ListPlus className="w-4 h-4" />
                </button>

                {/* Botão Compartilhar */}
                <button
                  id="hero-btn-share"
                  onClick={() => onShare(activeTrack)}
                  className="p-3 rounded-full bg-black/40 border border-[#e59a38]/30 text-[#ded0c5] hover:text-white hover:bg-black/60 transition-all hover:scale-105 active:scale-95"
                  title="Compartilhar faixa"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Coluna Direita: Capa de Álbum em Destaque com Balão de Play Integrado */}
            <div className="relative group shrink-0 self-center md:self-auto w-full sm:w-auto flex justify-center">
              <div 
                id="hero-cover-container"
                className="w-56 h-56 xs:w-64 xs:h-64 sm:w-64 sm:h-64 md:w-68 md:h-68 lg:w-72 lg:h-72 max-w-[88vw] aspect-square rounded-2xl bg-[#1a110a] border-2 border-[#e59a38]/40 shadow-[0_16px_40px_rgba(0,0,0,0.8)] overflow-hidden relative transition-all duration-500 group-hover:border-[#e59a38]/70"
              >
                <img 
                  src={activeTrack.coverUrl} 
                  alt={activeTrack.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                
                {/* Overlay Elegante com Balão de Play Flutuante */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/40 flex items-center justify-center p-3 sm:p-4">
                  {/* Balão de Play com Controles: Recuar, Play/Pausa, Avançar e Modo de Reprodução */}
                  <div 
                    id="hero-play-balloon-controls"
                    className="flex items-center gap-2 sm:gap-2.5 bg-[#140e0b]/92 backdrop-blur-xl px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border border-[#e59a38]/50 shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_20px_rgba(229,154,56,0.25)] shrink-0 max-w-[94%] select-none transition-transform duration-300 hover:scale-105"
                    style={{ WebkitBackdropFilter: 'blur(16px)', backdropFilter: 'blur(16px)' }}
                  >
                    {/* 1. Recuar (Slide / Faixa Anterior) */}
                    <button
                      id="hero-balloon-btn-prev"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrev();
                      }}
                      className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full text-[#ded0c5] hover:text-[#fdfaf6] hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center focus:outline-none"
                      title="Recuar (Faixa anterior)"
                      aria-label="Recuar para a faixa anterior"
                    >
                      <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
                    </button>

                    {/* 2. Balão Central de Play / Pause */}
                    <button
                      id="hero-balloon-btn-play"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayToggle(activeTrack);
                      }}
                      className={`w-11 h-11 sm:w-13 sm:h-13 shrink-0 rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all focus:outline-none ${
                        isThisPlaying 
                          ? 'bg-emerald-500 text-[#120d09] shadow-emerald-500/40 ring-2 ring-emerald-400/50' 
                          : 'bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09] shadow-[#e59a38]/40 ring-2 ring-[#e59a38]/50'
                      }`}
                      title={isThisPlaying ? 'Pausar' : 'Reproduzir'}
                      aria-label={isThisPlaying ? 'Pausar reprodução' : 'Iniciar reprodução'}
                    >
                      {isThisPlaying ? (
                        <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-[#120d09] shrink-0" />
                      ) : (
                        <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-[#120d09] ml-0.5 shrink-0" />
                      )}
                    </button>

                    {/* 3. Avançar (Slide / Próxima Faixa) */}
                    <button
                      id="hero-balloon-btn-next"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNext();
                      }}
                      className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full text-[#ded0c5] hover:text-[#fdfaf6] hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center focus:outline-none"
                      title="Avançar (Próxima faixa)"
                      aria-label="Avançar para a próxima faixa"
                    >
                      <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
                    </button>

                    {/* 4. Botão Único com Diferentes Funções: Aleatório, Reproduzir Apenas 1, Reproduzir Todos */}
                    <button
                      id="hero-balloon-btn-playback-mode"
                      onClick={handleTogglePlaybackMode}
                      className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full active:scale-90 transition-all flex items-center justify-center border focus:outline-none ${
                        currentMode === 'shuffle'
                          ? 'text-emerald-400 bg-emerald-500/25 border-emerald-400/60 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                          : currentMode === 'one'
                          ? 'text-[#e59a38] bg-[#e59a38]/25 border-[#e59a38]/60 shadow-[0_0_12px_rgba(229,154,56,0.35)]'
                          : 'text-[#ded0c5] hover:text-white hover:bg-white/15 border-white/20'
                      }`}
                      title={
                        currentMode === 'shuffle'
                          ? 'Modo atual: Aleatório (Clique para reproduzir todos)'
                          : currentMode === 'one'
                          ? 'Modo atual: Reproduzir apenas 1 (Clique para aleatório)'
                          : 'Modo atual: Reproduzir todos (Clique para reproduzir apenas 1)'
                      }
                      aria-label={`Modo de reprodução: ${currentMode}`}
                    >
                      {currentMode === 'shuffle' && (
                        <Shuffle className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
                      )}
                      {currentMode === 'one' && (
                        <Repeat1 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
                      )}
                      {currentMode === 'all' && (
                        <Repeat className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2] shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Crachá no rodapé da capa */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 bg-black/80 backdrop-blur-md rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#fdfaf6] flex items-center justify-between border border-white/15 shadow-sm">
                  <span className="truncate">{activeTrack.album || 'Single'}</span>
                  <span className="text-[#e59a38] font-mono text-[10px] ml-1.5 shrink-0 font-bold">{activeTrack.durationFormatted}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Barra Inferior do Carrossel: Indicadores de Posição e Miniaturas de Navegação Rápida */}
      {trackList.length > 1 && (
        <div className="relative z-10 px-6 pb-5 md:px-8 md:pb-6 pt-2 border-t border-[#e59a38]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Indicadores Visuais (Pills & Dots) */}
          <div className="flex items-center gap-2">
            {trackList.map((t, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`dot-${t.id}`}
                  onClick={() => handleSelectSlide(idx)}
                  className={`transition-all duration-300 rounded-full ${
                    isSelected
                      ? 'w-8 h-2.5 bg-[#e59a38] shadow-[0_0_12px_rgba(229,154,56,0.8)]'
                      : 'w-2.5 h-2.5 bg-white/30 hover:bg-white/60'
                  }`}
                  aria-label={`Ir para slide ${idx + 1}: ${t.title}`}
                  title={`${idx + 1}. ${t.title} - ${t.artist}`}
                />
              );
            })}
          </div>

          {/* Mini Seletor de Faixas do Carrossel (Visível em telas médias e superiores) */}
          <div className="hidden sm:flex items-center gap-2 overflow-x-auto max-w-xl scrollbar-none py-1">
            {trackList.map((t, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`mini-thumb-${t.id}`}
                  onClick={() => handleSelectSlide(idx)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[#e59a38] text-[#120d09] font-bold shadow-md'
                      : 'bg-black/30 hover:bg-black/50 text-[#ded0c5] border border-white/10'
                  }`}
                  title={`Ver ${t.title}`}
                >
                  <img
                    src={t.coverUrl}
                    alt=""
                    className="w-6 h-6 rounded object-cover shrink-0"
                  />
                  <div className="max-w-[120px] truncate">
                    <p className="text-[11px] truncate leading-tight">{t.title}</p>
                    <p className={`text-[9px] truncate ${isSelected ? 'text-[#120d09]/80 font-normal' : 'text-zinc-400'}`}>
                      {t.artist}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
