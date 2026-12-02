import { useEffect } from 'react';
import { useHunter } from '@/store/useHunter';

export function ToastHost() {
  const toasts = useHunter((s) => s.toasts);
  const dismiss = useHunter((s) => s.dismissToast);
  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => dismiss(toasts[0].id), 1800);
    return () => clearTimeout(id);
  }, [toasts, dismiss]);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone && t.tone !== 'gold' ? t.tone : ''}`}>{t.text}</div>
      ))}
    </div>
  );
}
