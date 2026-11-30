import React from 'react';
import { User, Upload, Shield, LogOut, Music } from 'lucide-react';
import { UserSession, ViewType } from '../../types';

interface AccountViewProps {
  userSession: UserSession | null;
  isAdminAuthenticated: boolean;
  onOpenAuthModal: (mode: 'login' | 'register') => void;
  onOpenAdminAccessModal: () => void;
  onLogoutUser: () => void;
  onLogoutAdmin: () => void;
  onNavigate: (view: ViewType) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  userSession,
  isAdminAuthenticated,
  onOpenAuthModal,
  onOpenAdminAccessModal,
  onLogoutUser,
  onLogoutAdmin,
  onNavigate,
}) => {
  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#FFD600]">NIL-SON MUSIC</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Conta</h1>
        <p className="text-xs sm:text-sm text-[#A1A1A1]">
          Ouvintes têm acesso livre para reproduzir, guardar favoritos e criar playlists. O cadastro simples é dedicado a artistas.
        </p>
      </div>

      {/* Artist Account Card */}
      <section className="rounded-3xl bg-[#191919] border border-white/10 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#202020] border border-white/10 flex items-center justify-center text-[#FFD600]">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {userSession ? userSession.name : 'Conta de Artista'}
              </h2>
              <p className="text-xs text-[#A1A1A1]">
                {userSession
                  ? `Artista registado · ${userSession.genre || 'Música'}`
                  : 'Crie a sua conta simples de artista ou inicie sessão'}
              </p>
            </div>
          </div>

          {userSession && (
            <button
              type="button"
              onClick={onLogoutUser}
              className="h-9 px-3 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          )}
        </div>

        {!userSession ? (
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenAuthModal('register')}
              className="h-11 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-sm hover:brightness-105 transition-all"
            >
              Criar Conta de Artista
            </button>
            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="h-11 px-5 rounded-xl bg-[#202020] border border-white/10 text-white font-semibold text-sm hover:bg-[#2a2a2a]"
            >
              Já tenho conta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
            <div className="p-3 rounded-xl bg-[#202020]">
              <p className="text-[#A1A1A1]">Género principal</p>
              <p className="font-semibold text-white mt-0.5">{userSession.genre || 'Não definido'}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#202020]">
              <p className="text-[#A1A1A1]">WhatsApp</p>
              <p className="font-semibold text-white mt-0.5">{userSession.whatsapp || 'Não informado'}</p>
            </div>
          </div>
        )}
      </section>

      {/* Send Music CTA */}
      <section className="rounded-3xl bg-[#191919] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#202020] flex items-center justify-center text-[#FFD600] shrink-0">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Divulgar Lançamento</h2>
            <p className="text-xs text-[#A1A1A1]">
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
      <section className="rounded-3xl bg-[#191919] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#202020] flex items-center justify-center text-[#FFD600] shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Administração NIL-SON MUSIC</h2>
            <p className="text-xs text-[#A1A1A1]">
              Área protegida para gestão do catálogo, assinatura sonora FFmpeg, blog e anúncios.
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
                className="h-10 px-3 rounded-xl bg-[#202020] border border-white/10 text-xs text-white"
              >
                Terminar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminAccessModal}
              className="h-10 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-white font-semibold text-xs"
            >
              Acesso Administrativo
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
