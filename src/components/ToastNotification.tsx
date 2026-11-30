import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface ToastNotificationProps {
  message: string | null;
  onDismiss: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-32 md:bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#FFD600] text-[#101010] font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 max-w-[92vw]"
    >
      <CheckCircle2 className="w-4 h-4 shrink-0" />
      <span className="truncate">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fechar aviso"
        className="p-1 rounded-lg hover:bg-black/10 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
