import { useEffect, type ReactNode } from 'react';
import { Close } from '@/components/icons';

/** Bottom sheet (System window) with Escape/overlay close. */
export function Sheet({ open, onClose, title, children, red }: { open: boolean; onClose: () => void; title: string; children: ReactNode; red?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className={`win sheet ${red ? 'red' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tab" style={{ margin: 0 }}>◆ {title}</span>
          <button type="button" className="stp" aria-label="Close" onClick={onClose}><Close size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
