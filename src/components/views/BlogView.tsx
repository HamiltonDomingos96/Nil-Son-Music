import React, { useState } from 'react';
import { ArrowLeft, Share2, Calendar, Clock, User } from 'lucide-react';
import { BlogArticle, BlogCategory, AdBanner } from '../../types';
import { CoverArt } from '../CoverArt';
import { AdSlot } from '../AdSlot';

const BLOG_CATEGORIES: ('Todas' | BlogCategory)[] = [
  'Todas',
  'Música Angolana',
  'Notícias',
  'Lançamentos',
  'Hip-Hop',
  'Entrevistas',
  'Cultura',
  'Eventos',
  'Música Internacional',
];

interface BlogViewProps {
  articles: BlogArticle[];
  selectedArticle: BlogArticle | null;
  adBanners: AdBanner[];
  onSelectArticle: (article: BlogArticle | null) => void;
  onShowToast: (msg: string) => void;
  onInternalNavigate: (path: string) => void;
}

export const BlogView: React.FC<BlogViewProps> = ({
  articles,
  selectedArticle,
  adBanners,
  onSelectArticle,
  onShowToast,
  onInternalNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | BlogCategory>('Todas');

  if (selectedArticle) {
    const shareUrl = `${window.location.origin}/blog/${selectedArticle.slug}`;
    const related = articles
      .filter((a) => a.id !== selectedArticle.id)
      .sort((a, b) => (a.category === selectedArticle.category ? -1 : 1))
      .slice(0, 3);

    return (
      <article className="max-w-4xl mx-auto space-y-8 pb-8">
        <button
          type="button"
          onClick={() => onSelectArticle(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Blog</span>
        </button>

        <header className="space-y-4">
          <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
            {selectedArticle.category}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#121212] dark:text-white leading-tight">
            {selectedArticle.title}
          </h1>
          <p className="text-base sm:text-lg text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
            {selectedArticle.excerpt}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-black/10 dark:border-white/10 text-xs text-[#575757] dark:text-[#A1A1A1]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#121212] dark:text-white font-medium">
                <User className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                {selectedArticle.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {selectedArticle.publishedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {selectedArticle.readTime} de leitura
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl);
                onShowToast('Link do artigo copiado!');
              }}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#EFEFEA] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white font-semibold flex items-center gap-1.5 shadow-xs dark:shadow-none"
            >
              <Share2 className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
              <span>Partilhar</span>
            </button>
          </div>
        </header>

        <div className="aspect-[16/9] w-full rounded-3xl overflow-hidden bg-[#EFEFEA] dark:bg-[#191919] border border-black/10 dark:border-white/10">
          <CoverArt
            src={selectedArticle.imageUrl}
            alt={selectedArticle.title}
            rounded="rounded-3xl"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-5 text-base sm:text-lg text-[#1F1F1F] dark:text-white/90 leading-relaxed">
          {selectedArticle.content.map((para, idx) => (
            <React.Fragment key={idx}>
              <p>{para}</p>
              {idx === 0 && (
                <AdSlot
                  placement="article_inline"
                  banners={adBanners}
                  onInternalNavigate={onInternalNavigate}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        {selectedArticle.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-black/10 dark:border-white/10">
            <span className="text-xs text-[#575757] dark:text-[#A1A1A1] mr-1">Etiquetas:</span>
            {selectedArticle.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-lg bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-xs text-[#121212] dark:text-white"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none text-xs text-[#575757] dark:text-[#A1A1A1]">
          <span className="font-semibold text-[#121212] dark:text-white">Partilhar artigo:</span>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${selectedArticle.title} — ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
          >
            WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
          >
            Facebook
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(selectedArticle.title)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
          >
            X / Twitter
          </a>
        </div>

        {related.length > 0 && (
          <section className="space-y-4 pt-4">
            <h2 className="font-display text-xl font-bold text-[#121212] dark:text-white">Artigos Relacionados</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {related.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onSelectArticle(art)}
                  className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl overflow-hidden border border-black/10 dark:border-white/5 shadow-xs dark:shadow-none text-left transition-colors flex flex-col"
                >
                  <div className="aspect-[16/10] w-full bg-[#EFEFEA] dark:bg-[#191919]">
                    <CoverArt src={art.imageUrl} alt={art.title} rounded="rounded-none" />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] font-medium text-[#8A6500] dark:text-[#FFD600]">{art.category}</p>
                    <h3 className="text-sm font-bold text-[#121212] dark:text-white line-clamp-2">{art.title}</h3>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  const filteredArticles =
    selectedCategory === 'Todas'
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Editorial NIL-SON MUSIC</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
          Blog e Notícias Musicais
        </h1>
        <p className="text-xs sm:text-sm text-[#575757] dark:text-[#A1A1A1] max-w-2xl">
          Actualizações da música angolana, novos lançamentos, entrevistas exclusivas, cultura urbana e eventos.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {BLOG_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-[#FFD600] text-[#101010]'
                : 'bg-white text-[#575757] hover:text-[#121212] dark:bg-[#191919] dark:text-[#A1A1A1] dark:hover:text-white border border-black/10 dark:border-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filteredArticles.length === 0 ? (
        <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#121212] dark:text-white">Sem artigos nesta categoria ainda</p>
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
            Novos conteúdos editoriais podem ser publicados pelo Administrador a qualquer momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              onClick={() => onSelectArticle(article)}
              className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl overflow-hidden border border-black/10 hover:border-black/20 dark:border-white/5 dark:hover:border-white/15 shadow-xs dark:shadow-none transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/10] w-full bg-[#EFEFEA] dark:bg-[#191919] overflow-hidden">
                <CoverArt
                  src={article.imageUrl}
                  alt={article.title}
                  rounded="rounded-none"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#8A6500] dark:text-[#FFD600]">
                    {article.category} · {article.publishedAt}
                  </p>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#121212] dark:text-white leading-snug line-clamp-2">
                    {article.title}
                  </h2>
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1] line-clamp-3 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>
                <div className="pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs text-[#575757] dark:text-[#A1A1A1]">
                  <span>{article.author}</span>
                  <span className="font-semibold text-[#8A6500] dark:text-[#FFD600]">Ler artigo →</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
