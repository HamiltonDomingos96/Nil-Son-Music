import React from 'react';
import { X, Headphones, Mic2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFlow: (mode: 'choose-role' | 'login' | 'register-listener' | 'register-artist') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSelectFlow,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">NIL-SON MUSIC · Criar Conta</h2>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Seleccione o perfil que melhor corresponde a si</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#575757] hover:text-[#121212] hover:bg-[#EFEFEA] dark:text-[#A1A1A1] dark:hover:text-white dark:hover:bg-[#202020]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectFlow('register-listener');
            }}
            className="w-full p-4 rounded-2xl bg-[#F5F5F2] hover:bg-[#EFEFEA] dark:bg-[#202020] dark:hover:bg-[#262626] border border-black/10 dark:border-white/10 text-left flex items-start gap-3.5 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#101010] text-[#8A6500] dark:text-[#FFD600] border border-black/10 dark:border-transparent flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#121212] dark:text-white">SOU OUVINTE</p>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-0.5">
                Descobrir músicas, seguir artistas e guardar favoritos e playlists.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectFlow('register-artist');
            }}
            className="w-full p-4 rounded-2xl bg-[#F5F5F2] hover:bg-[#EFEFEA] dark:bg-[#202020] dark:hover:bg-[#262626] border border-[#C79A00]/60 dark:border-[#FFD600]/40 text-left flex items-start gap-3.5 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#FFD600] text-[#101010] flex items-center justify-center shrink-0">
              <Mic2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#121212] dark:text-white">SOU ARTISTA</p>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-0.5">
                Perfil profissional em 6 etapas, booking, shows e propostas de feats.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectFlow('login');
            }}
            className="w-full h-11 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#101010] dark:hover:bg-[#202020] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white hover:border-[#C79A00] dark:hover:border-[#FFD600] transition-colors"
          >
            Já tenho conta · Iniciar Sessão
          </button>
        </div>
      </div>
    </div>
  );
};
