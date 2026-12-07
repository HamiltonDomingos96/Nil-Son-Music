import React from 'react';
import {
  User,
  Upload,
  Shield,
  LogOut,
  Music,
  Headphones,
  Mic2,
  ArrowRight,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { UserSession, ViewType } from '../../types';

interface AccountViewProps {
  userSession: UserSession | null;
  isAdminAuthenticated: boolean;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenAuthOnboarding: (mode: 'choose-role' | 'login' | 'register-listener' | 'register-artist') => void;
  onOpenAdminAccessModal: () => void;
  onLogoutUser: () => void;
  onLogoutAdmin: () => void;
  onNavigate: (view: ViewType) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  userSession,
  isAdminAuthenticated,
  theme = 'dark',
  onToggleTheme,
  onOpenAuthOnboarding,
  onOpenAdminAccessModal,
  onLogoutUser,
  onLogoutAdmin,
  onNavigate,
}) => {
  const needsLegacyMigration = Boolean(userSession && !userSession.role);
  const isArtist = userSession?.role === 'artist';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">NIL-SON MUSIC</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
          Contas & Ecossistema
        </h1>
        <p className="text-xs sm:text-sm text-[#575757] dark:text-[#A1A1A1]">
          Experiências dedicadas para Ouvintes e Artistas Profissionais com controlo de privacidade e painel próprio.
        </p>
      </div>

      {/* Appearance / Theme Card */}
      {onToggleTheme && (
        <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] shrink-0">
              {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121212] dark:text-white">
                Aparência da Plataforma
              </h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Escolha entre Modo Claro (ideal para navegação diurna) e Modo Escuro (ambiente nocturno).
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-xl bg-[#EFEFEA] dark:bg-[#101010] p-1 border border-black/10 dark:border-white/10 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                if (theme !== 'light') onToggleTheme();
              }}
              aria-pressed={theme === 'light'}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                theme === 'light'
                  ? 'bg-[#FFD600] text-[#101010] shadow-xs'
                  : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Modo Claro</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (theme !== 'dark') onToggleTheme();
              }}
              aria-pressed={theme === 'dark'}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                theme === 'dark'
                  ? 'bg-[#FFD600] text-[#101010] shadow-xs'
                  : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Modo Escuro</span>
            </button>
          </div>
        </section>
      )}

      {/* Legacy Account Migration Prompt */}
      {needsLegacyMigration && userSession && (
        <section className="rounded-3xl bg-white dark:bg-[#191919] border border-[#C79A00]/60 dark:border-[#FFD600]/50 shadow-xs dark:shadow-none p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#8A6500] dark:text-[#FFD600] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#121212] dark:text-white">
                Complete a migração da sua conta ({userSession.name})
              </h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Seleccione se pretende utilizar a sua conta como Ouvinte ou Artista Profissional. As suas playlists e favoritos estão preservados.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('auth-onboarding')}
            className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs shrink-0"
          >
            Escolher Tipo de Conta
          </button>
        </section>
      )}

      {/* Authenticated User Card OR Account Choice Cards */}
      {userSession && !needsLegacyMigration ? (
        <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] overflow-hidden shrink-0">
                {userSession.avatarUrl ? (
                  <img
                    src={userSession.avatarUrl}
                    alt={userSession.name}
                    className="w-full h-full object-cover"
                  />
                ) : isArtist ? (
                  <Mic2 className="w-6 h-6" />
                ) : (
                  <Headphones className="w-6 h-6" />
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#8A6500] dark:text-[#FFD600]">
                  {isArtist ? 'CONTA DE ARTISTA' : 'CONTA DE OUVINTE'}
                </p>
                <h2 className="text-lg font-bold text-[#121212] dark:text-white">{userSession.name}</h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                  {userSession.email || userSession.genre || 'Conta activa na NIL-SON MUSIC'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onNavigate(isArtist ? 'artist-dashboard' : 'listener-dashboard')
                }
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs flex items-center gap-1.5"
              >
                <span>{isArtist ? 'Abrir Painel de Artista' : 'Abrir Painel de Ouvinte'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLogoutUser}
                className="h-10 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-black/10 dark:border-white/10">
            <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#202020]">
              <p className="text-[#575757] dark:text-[#A1A1A1]">Tipo de Conta</p>
              <p className="font-semibold text-[#121212] dark:text-white mt-0.5">
                {isArtist ? 'Artista Profissional' : 'Ouvinte'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#202020]">
              <p className="text-[#575757] dark:text-[#A1A1A1]">País</p>
              <p className="font-semibold text-[#121212] dark:text-white mt-0.5">
                {userSession.country || 'Angola'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#202020]">
              <p className="text-[#575757] dark:text-[#A1A1A1]">Estado</p>
              <p className="font-semibold text-[#121212] dark:text-white mt-0.5">
                {isArtist
                  ? userSession.moderationStatus === 'approved'
                    ? 'Aprovado'
                    : 'Em revisão editorial'
                  : 'Activo'}
              </p>
            </div>
          </div>
        </section>
      ) : !userSession ? (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] text-[#8A6500] dark:text-[#FFD600] flex items-center justify-center">
                  <Headphones className="w-6 h-6" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#121212] dark:text-white">SOU OUVINTE</h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                  Quero descobrir músicas, acompanhar artistas, ouvir lançamentos e criar a minha biblioteca musical.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthOnboarding('register-listener')}
                className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs"
              >
                REGISTAR COMO OUVINTE
              </button>
            </article>

            <article className="rounded-3xl bg-white dark:bg-[#191919] border border-[#C79A00]/60 dark:border-[#FFD600]/35 shadow-xs dark:shadow-none p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
                  <Mic2 className="w-6 h-6" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#121212] dark:text-white">SOU ARTISTA</h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                  Sou músico, cantor, rapper, DJ, produtor ou profissional musical e quero divulgar os meus trabalhos, apresentar o meu perfil profissional e receber oportunidades de booking e colaborações.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthOnboarding('register-artist')}
                className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs"
              >
                REGISTAR COMO ARTISTA
              </button>
            </article>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Já tem conta de Ouvinte ou Artista registada na NIL-SON MUSIC?
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuthOnboarding('login')}
              className="h-10 px-5 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white shrink-0"
            >
              Entrar na Minha Conta
            </button>
          </div>
        </section>
      ) : null}

      {/* Send Music CTA */}
      <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] shrink-0">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#121212] dark:text-white">Divulgar Lançamento</h2>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
              Submeta a sua música para avaliação editorial e assinatura sonora oficial.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('submit-music')}
          className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          <span>Enviar Música</span>
        </button>
      </section>

      {/* Protected Admin Access */}
      <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#121212] dark:text-white">Administração NIL-SON MUSIC</h2>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
              Área protegida para moderação de artistas e ouvintes, assinatura sonora FFmpeg, blog e anúncios.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          {isAdminAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('admin-dashboard')}
                className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
              >
                Abrir Painel Admin
              </button>
              <button
                type="button"
                onClick={onLogoutAdmin}
                className="h-10 px-3 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs text-[#121212] dark:text-white"
              >
                Terminar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminAccessModal}
              className="h-10 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white font-semibold text-xs"
            >
              Acesso Administrativo
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
