import type { ReactNode } from 'react';

type Tone = 'cyan' | 'v' | 'g' | 'r' | 't';

export function Tab({ children, tone = 'cyan' }: { children: ReactNode; tone?: Tone }) {
  return <span className={`tab ${tone === 'cyan' ? '' : tone}`}>◆ {children}</span>;
}

export function HudHeader({ title, red = false }: { title: string; red?: boolean }) {
  return (
    <div className={`hud-h ${red ? 'red' : ''}`}>
      <span className="ex" aria-hidden="true">!</span>
      <span className="tt">{title}</span>
    </div>
  );
}

interface Props {
  children: ReactNode;
  red?: boolean;
  /** Small Michroma tab label (secondary windows). */
  tab?: string;
  tabTone?: Tone;
  /** Big HUD header box (primary System windows). */
  header?: string;
  subtitle?: string;
  footer?: ReactNode;
  tight?: boolean;
  className?: string;
  label?: string;
}

/** The holographic System window: HUD frame, corner dots, top notch; red variant for penalty / Red Gates. */
export function SystemWindow({ children, red, tab, tabTone, header, subtitle, footer, tight, className = '', label }: Props) {
  return (
    <section className={`win ${red ? 'red' : ''} ${tight ? 'tight' : ''} ${className}`} aria-label={label ?? header ?? tab}>
      {tab && <Tab tone={tabTone ?? (red ? 'r' : 'cyan')}>{tab}</Tab>}
      {header && <HudHeader title={header} red={red} />}
      {subtitle && <div className="hud-sub">[{subtitle}]</div>}
      {(header || subtitle) && <div className="hud-div" />}
      {children}
      {footer && <div className="hud-foot">{footer}</div>}
    </section>
  );
}

export interface SysLine { tag: string; text: string; level?: 'info' | 'warn' | 'stop' }

export function SysLines({ lines }: { lines: SysLine[] }) {
  return (
    <div className="sys" role="log" aria-live="polite">
      {lines.map((l, i) => (
        <p key={i} className={l.level && l.level !== 'info' ? l.level : ''}>
          <span>[{l.tag}]</span>
          {l.text}
        </p>
      ))}
    </div>
  );
}
