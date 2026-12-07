import React, { useState, useEffect } from 'react';
import { Shield, Key, AlertCircle, X, Lock } from 'lucide-react';
import { fetchAdminAuthStatus, loginAdminPasscode, setupAdminPasscode } from '../services/api';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string, adminName: string) => void;
  onShowToast: (msg: string) => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [passkey, setPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    fetchAdminAuthStatus().then((st) => {
      setNeedsSetup(st.needsSetup);
      setIsOffline(Boolean(st.offline));
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isOffline) {
      setError('Servidor de autenticação administrativo indisponível neste ambiente estático.');
      return;
    }

    if (needsSetup) {
      if (passkey.trim().length < 6) {
        setError('A palavra-passe inicial deve ter pelo menos 6 caracteres.');
        return;
      }
      if (passkey !== confirmPasskey) {
        setError('As palavras-passe não coincidem.');
        return;
      }
      setIsLoading(true);
      try {
        const res = await setupAdminPasscode(passkey.trim());
        if (res.ok && res.token) {
          onShowToast('Palavra-passe administrativa definida e sessão iniciada.');
          onSuccess(res.token, res.name || 'Administrador Nil-Son');
          setPasskey('');
          setConfirmPasskey('');
          onClose();
        } else {
          setError(res.error || 'Erro ao configurar palavra-passe.');
        }
      } catch {
        setError('Erro de ligação ao servidor.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginAdminPasscode(passkey.trim());
      if (res.ok && res.token) {
        onShowToast('Sessão administrativa iniciada.');
        onSuccess(res.token, res.name || 'Administrador Nil-Son');
        setPasskey('');
        onClose();
      } else {
        if (res.needsSetup) setNeedsSetup(true);
        setError(res.error || 'Palavra-passe administrativa incorreta.');
      }
    } catch {
      setError('Erro de ligação ao servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121212] dark:text-white">
                {needsSetup ? 'Configurar Acesso Admin' : 'Acesso Administrativo'}
              </h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">NIL-SON MUSIC · Área Restrita</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-[#575757] hover:text-[#121212] hover:bg-[#EFEFEA] dark:text-[#A1A1A1] dark:hover:text-white dark:hover:bg-[#202020]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 text-xs text-[#575757] dark:text-[#A1A1A1] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0 mt-0.5" />
            <p>
              {needsSetup
                ? 'Primeira execução detectada. Defina a palavra-passe mestra para proteger o painel administrativo e o processamento de assinatura sonora.'
                : 'Introduza a palavra-passe administrativa verificada no servidor para gerir músicas, assinatura sonora, blog e anúncios.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
              {needsSetup ? 'Definir Palavra-passe Admin' : 'Palavra-passe Administrativa'}
            </label>
            <div className="relative">
              <Key className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoFocus
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                Confirmar Palavra-passe
              </label>
              <input
                type="password"
                required
                value={confirmPasskey}
                onChange={(e) => setConfirmPasskey(e.target.value)}
                placeholder="Repita a palavra-passe"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-4 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm transition-all disabled:opacity-60"
          >
            {isLoading
              ? 'A verificar...'
              : needsSetup
              ? 'Guardar e Entrar no Painel'
              : 'Entrar no Painel Administrativo'}
          </button>
        </form>
      </div>
    </div>
  );
};
