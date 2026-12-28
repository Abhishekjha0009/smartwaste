import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useSocket();

  if (!toasts || toasts.length === 0) return null;

  const getToastStyle = (type) => {
    switch (type) {
      case 'error':
        return {
          border: 'border-rose-500/40 bg-rose-950/90 text-rose-200',
          icon: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        };
      case 'warning':
        return {
          border: 'border-amber-500/40 bg-amber-950/90 text-amber-200',
          icon: <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
        };
      case 'info':
        return {
          border: 'border-cyan-500/40 bg-slate-900/95 text-slate-200',
          icon: <Info className="w-4 h-4 text-cyan-400 shrink-0" />
        };
      default:
        return {
          border: 'border-emerald-500/40 bg-slate-900/95 text-emerald-100',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        };
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const style = getToastStyle(toast.type);
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto backdrop-blur-xl border ${style.border} rounded-2xl px-4 py-3 shadow-2xl flex items-start gap-3 text-xs animate-in fade-in slide-in-from-bottom-2`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <p className="flex-1 leading-relaxed font-medium">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
