import { CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types';

export function ToastContainer({ toasts }: { toasts: ToastMessage[] }) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'error' ? (
            <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          ) : toast.type === 'info' ? (
            <Info className="w-4 h-4 text-[#B8893B] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto sheet-enter flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#111111] text-[#F7F4EF] dark:bg-white dark:text-[#111111] shadow-lg text-sm font-medium border border-white/10 dark:border-black/10"
          >
            {icon}
            <span className="leading-snug">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
