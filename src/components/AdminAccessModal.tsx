import React, { useState } from 'react';
import { Shield, Key, Lock, AlertCircle, CheckCircle, X } from 'lucide-react';
import { UserSession } from '../types';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (adminSession: UserSession) => void;
  onShowToast: (msg: string) => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onShowToast
}) => {
  const [passkey, setPasskey] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Chaves válidas de Administrador
    const cleanKey = passkey.trim().toLowerCase();
    if (cleanKey === 'nilson2026' || cleanKey === 'admin' || cleanKey === 'hamiltondomingos703@gmail.com') {
      const adminSession: UserSession = {
        id: 'admin-master',
        name: 'Administrador Nil-Son',
        role: 'admin',
        isAdmin: true,
        email: 'hamiltondomingos703@gmail.com',
        registeredAt: new Date().toISOString()
      };
      localStorage.setItem('user_session', JSON.stringify(adminSession));
      onSuccess(adminSession);
      onShowToast('Acesso de Administrador Concedido! 🛡️');
      onClose();
    } else {
      setError('Chave de segurança incorreta. Apenas a administração tem acesso.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 text-left"
      onClick={onClose}
    >
      <div 
        className="bg-[#18110b] border border-[#e59a38]/40 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 bg-gradient-to-r from-[#2e190d] via-[#1a110a] to-[#120d09] border-b border-[#382417] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#e59a38] text-[#120d09] flex items-center justify-center">
              <Shield className="w-5 h-5 fill-[#120d09]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Acesso do Administrador</h2>
              <p className="text-xs text-[#bda998]">Controle e Publicação de Músicas</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full text-[#bda998] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleVerify} className="p-6 space-y-4">
          <div className="p-3 bg-[#e59a38]/10 border border-[#e59a38]/20 rounded-xl text-xs text-[#ded0c5] space-y-1">
            <p className="font-bold text-[#e59a38] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Área Restrita da Direção
            </p>
            <p className="text-[11px] text-[#bda998]">
              Apenas administradores podem avaliar, aprovar e publicar faixas oficiais no catálogo da plataforma.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#ded0c5] mb-1.5">
              Chave de Acesso / Senha do Admin
            </label>
            <div className="relative">
              <Key className="w-4 h-4 text-[#e59a38] absolute left-3 top-3" />
              <input
                type="password"
                required
                autoFocus
                placeholder="Insira a chave (ex: nilson2026)"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                className="w-full bg-[#120d09] border border-[#3d2719] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-[#6e5442] focus:outline-none focus:border-[#e59a38]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 bg-[#e59a38] hover:bg-[#f5a746] active:scale-95 text-[#120d09] font-black text-sm rounded-xl transition-all shadow-lg"
            >
              Verificar e Entrar como Administrador
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
