import React from 'react';
import { ArrowLeft, Compass, Music2 } from 'lucide-react';

export type NotFoundKind = 'page' | 'track' | 'artist' | 'article' | 'playlist';

interface NotFoundViewProps {
  kind?: NotFoundKind;
  onGoHome: () => void;
  onDiscover: () => void;
}

const NOT_FOUND_COPY: Record<
  NotFoundKind,
  { code: string; title: string; description: string }
> = {
  page: {
    code: 'Erro 404',
    title: 'Página não encontrada',
    description:
      'O endereço solicitado não existe ou já não está disponível na NIL-SON MUSIC.',
  },
  track: {
    code: 'Erro 404 · Música',
    title: 'Música não encontrada',
    description:
      'Não encontrámos esta faixa no catálogo público. Verifica o link ou explora os lançamentos disponíveis.',
  },
  artist: {
    code: 'Erro 404 · Artista',
    title: 'Artista não encontrado',
    description:
      'Este perfil de artista não existe ou não está disponível publicamente neste momento.',
  },
  article: {
    code: 'Erro 404 · Blog',
    title: 'Artigo não encontrado',
    description:
      'A notícia ou artigo editorial solicitado não existe ou foi removido.',
  },
  playlist: {
    code: 'Erro 404 · Playlist',
    title: 'Playlist não encontrada',
    description:
      'Esta playlist não existe ou encontra-se guardada apenas no dispositivo onde foi criada.',
  },
};

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  kind = 'page',
  onGoHome,
  onDiscover,
}) => {
  const copy = NOT_FOUND_COPY[kind];

  return (
    <section
      aria-labelledby="not-found-heading"
      className="max-w-2xl mx-auto py-12 px-4"
    >
      <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-7 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 flex items-center justify-center">
          <Music2 className="w-7 h-7 text-[#8A6500] dark:text-[#FFD600]" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono-tabular font-semibold uppercase tracking-wider text-[#8A6500] dark:text-[#FFD600]">
            {copy.code}
          </p>
          <h1
            id="not-found-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white tracking-tight"
          >
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-[#575757] dark:text-[#A1A1A1] max-w-lg mx-auto leading-relaxed">
            {copy.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="h-11 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Início</span>
          </button>
          <button
            type="button"
            onClick={onDiscover}
            className="h-11 px-5 rounded-xl bg-[#F5F5F2] hover:bg-[#EFEFEA] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white font-semibold text-xs inline-flex items-center gap-2 transition-colors"
          >
            <Compass className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
            <span>Explorar Músicas</span>
          </button>
        </div>
      </div>
    </section>
  );
};
