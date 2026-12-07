import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Megaphone,
  Music2,
  ArrowRight,
} from 'lucide-react';
import { Track, BlogArticle, AdBanner } from '../types';
import { CoverArt } from './CoverArt';
import fallbackCover from '../assets/images/cover_nilo_vibe_1796017081553.jpg';

interface CarouselSlide {
  id: string;
  kind: 'music' | 'news' | 'ad';
  eyebrow: string;
  title: string;
  subtitle?: string;
  description: string;
  coverUrl: string;
  track?: Track;
  article?: BlogArticle;
  ad?: AdBanner;
}

interface FeaturedCarouselProps {
  tracks: Track[];
  articles: BlogArticle[];
  adBanners: AdBanner[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onSelectArtist: (artistId: string) => void;
  onOpenArticle: (article: BlogArticle) => void;
  onInternalNavigate: (path: string) => void;
}

export const FeaturedCarousel: React.FC<FeaturedCarouselProps> = ({
  tracks,
  articles,
  adBanners,
  currentTrack,
  isPlaying,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onSelectArtist,
  onOpenArticle,
  onInternalNavigate,
}) => {
  const slides: CarouselSlide[] = React.useMemo(() => {
    const items: CarouselSlide[] = [];

    const mainTrack = tracks.find((t) => t.isPromoted) || tracks[0];
    if (mainTrack) {
      items.push({
        id: `slide-music-${mainTrack.id}`,
        kind: 'music',
        eyebrow: `Música em Destaque · ${mainTrack.genre}`,
        title: mainTrack.title,
        subtitle: mainTrack.artist,
        description:
          mainTrack.description ||
          mainTrack.promoTagline ||
          'Ouve agora na NIL-SON MUSIC e faz download gratuito com assinatura sonora oficial.',
        coverUrl: mainTrack.coverUrl,
        track: mainTrack,
      });
    }

    const mainArticle = articles[0];
    if (mainArticle) {
      items.push({
        id: `slide-news-${mainArticle.id}`,
        kind: 'news',
        eyebrow: `Notícia · ${mainArticle.category}`,
        title: mainArticle.title,
        subtitle: `${mainArticle.author} · ${mainArticle.publishedAt}`,
        description: mainArticle.excerpt,
        coverUrl: mainArticle.imageUrl,
        article: mainArticle,
      });
    }

    const activeAd =
      adBanners.find((b) => b.active && b.placement === 'hero_sponsor') ||
      adBanners.find((b) => b.active);
    if (activeAd) {
      items.push({
        id: `slide-ad-${activeAd.id}`,
        kind: 'ad',
        eyebrow: `Publicidade · ${activeAd.advertiserName}`,
        title: activeAd.headline,
        subtitle: `Patrocínio Oficial · NIL-SON MUSIC`,
        description:
          'Promove o teu lançamento, marca ou evento na homepage da NIL-SON MUSIC e alcança novos ouvintes.',
        coverUrl: activeAd.imageUrl || mainTrack?.coverUrl || fallbackCover,
        ad: activeAd,
      });
    }

    const secondTrack = tracks.find((t) => t.id !== mainTrack?.id);
    if (secondTrack) {
      items.push({
        id: `slide-music-${secondTrack.id}`,
        kind: 'music',
        eyebrow: `Novo Lançamento · ${secondTrack.genre}`,
        title: secondTrack.title,
        subtitle: secondTrack.artist,
        description:
          secondTrack.description ||
          'Descoberta recente disponível para streaming contínuo e download em MP3.',
        coverUrl: secondTrack.coverUrl,
        track: secondTrack,
      });
    }

    return items;
  }, [tracks, articles, adBanners]);

  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex]);

  if (!activeSlide) return null;

  const isSlideTrackPlaying =
    activeSlide.kind === 'music' &&
    Boolean(activeSlide.track) &&
    isPlaying &&
    currentTrack?.id === activeSlide.track?.id;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Carrossel de Destaque"
      className="relative rounded-3xl overflow-hidden bg-[#191919] border border-black/10 dark:border-white/10 min-h-[340px] sm:min-h-[400px] lg:min-h-[440px] flex flex-col justify-end shadow-lg dark:shadow-2xl"
    >
      {/* Full-Bleed Background Cover Image */}
      <div className="absolute inset-0">
        <CoverArt
          src={activeSlide.coverUrl}
          alt={activeSlide.title}
          rounded="rounded-none"
          className="w-full h-full object-cover object-center transition-transform duration-700 scale-[1.02]"
        />
        {/* Layered Overlays for Readable Overlaid Text */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/75 to-black/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101010]/95 via-[#101010]/65 to-transparent" />
      </div>

      {/* Top Overlay Bar: Category Indicators + Prev/Next Controls */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {slides.map((s, idx) => {
            const isCurrent = idx === safeIndex;
            const label =
              s.kind === 'music' ? 'Música' : s.kind === 'news' ? 'Notícia' : 'Publicidade';
            const Icon =
              s.kind === 'music' ? Music2 : s.kind === 'news' ? Newspaper : Megaphone;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-8 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all backdrop-blur-md ${
                  isCurrent
                    ? 'bg-[#FFD600] text-[#101010]'
                    : 'bg-black/50 text-white/85 hover:text-white border border-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {slides.length > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Destaque anterior"
              className="w-10 h-10 rounded-xl bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Próximo destaque"
              className="w-10 h-10 rounded-xl bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Content Overlaid on Cover */}
      <div className="relative z-10 px-5 sm:px-8 pb-6 sm:pb-8 pt-12 mt-auto">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold text-[#FFD600] tracking-wide">
            {activeSlide.eyebrow}
          </p>

          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
            {activeSlide.title}
          </h1>

          {activeSlide.subtitle && (
            activeSlide.kind === 'music' && activeSlide.track?.artistId ? (
              <button
                type="button"
                onClick={() => onSelectArtist(activeSlide.track!.artistId!)}
                className="text-sm sm:text-base font-semibold text-white/95 hover:text-[#FFD600] transition-colors block text-left"
              >
                {activeSlide.subtitle}
              </button>
            ) : (
              <p className="text-sm sm:text-base font-semibold text-white/90">
                {activeSlide.subtitle}
              </p>
            )
          )}

          <p className="text-xs sm:text-sm text-[#DEDEDE] leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-xl">
            {activeSlide.description}
          </p>

          {/* Overlaid Actions + Slide Dots */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {activeSlide.kind === 'music' && activeSlide.track && (
                <>
                  <button
                    type="button"
                    onClick={() => onPlayToggle(activeSlide.track!)}
                    className="h-11 px-5 sm:px-6 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center gap-2 transition-all active:scale-95"
                  >
                    {isSlideTrackPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-[#101010]" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-[#101010]" />
                        <span>Ouvir Agora</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDownloadModal(activeSlide.track!)}
                    className="h-11 px-4 sm:px-5 rounded-xl bg-black/60 hover:bg-black/80 border border-white/20 text-white font-semibold text-sm flex items-center gap-2 backdrop-blur-md transition-colors"
                  >
                    <ArrowDownToLine className="w-4 h-4 text-[#FFD600]" />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenTrack(activeSlide.track!)}
                    className="h-11 px-3 text-xs sm:text-sm font-medium text-white/85 hover:text-[#FFD600] transition-colors"
                  >
                    Ver ficha
                  </button>
                </>
              )}

              {activeSlide.kind === 'news' && activeSlide.article && (
                <button
                  type="button"
                  onClick={() => onOpenArticle(activeSlide.article!)}
                  className="h-11 px-6 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center gap-2 transition-all active:scale-95"
                >
                  <span>Ler Notícia</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {activeSlide.kind === 'ad' && activeSlide.ad && (
                <button
                  type="button"
                  onClick={() => onInternalNavigate(activeSlide.ad!.targetUrl)}
                  className="h-11 px-6 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center gap-2 transition-all active:scale-95"
                >
                  <span>{activeSlide.ad.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Slides em destaque">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`Slide ${idx + 1}: ${s.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIndex ? 'w-7 bg-[#FFD600]' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Bottom Auto-Rotation Progress Bar */}
      {slides.length > 1 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/15 z-20">
          <div
            key={activeSlide.id}
            className="h-full bg-[#FFD600] animate-carousel-progress"
          />
        </div>
      )}
    </section>
  );
};
