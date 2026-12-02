import type { ReactNode } from 'react';

type Tone = 'cyan' | 'v' | 'g' | 'r' | 't';

export function Tab({ children, tone = 'cyan' }: { children: ReactNode; tone?: Tone }) {
  return <span className={`tab ${tone === 'cyan' ? '' : tone}`}>◆ {children}</span>;
}

export function HudHeader({ title, red = false }: { title: string; red?: boolean }) {
  return (
    <div className={`hud-h ${red ? 'red' : ''}`}>
      <span className="ex" aria-hidden="true"><i>!</i></span>
      <span className="tt">{title}</span>
    </div>
  );
}

interface Props {
  children: ReactNode;
  red?: boolean;
  /** Small Play tab label (secondary windows). */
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

/** The holographic System window: chamfered glowing frame, light rails, top notch; red variant for penalty / Red Gates. */
export function SystemWindow({ children, red, tab, tabTone, header, subtitle, footer, tight, className = '', label }: Props) {
  return (
    <section className={`win ${red ? 'red' : ''} ${tight ? 'tight' : ''} ${className}`} aria-label={label ?? header ?? tab}>
      {tab && <Tab tone={tabTone ?? (red ? 'r' : 'cyan')}>{tab}</Tab>}
      {header && <HudHeader title={header} red={red} />}
      {subtitle && <p className="hud-sub">[{subtitle}]</p>}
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

/** Underlined GOAL heading used above quest counters. */
export function Goal({ children = 'GOAL' }: { children?: ReactNode }) {
  return <div className="goal" role="heading" aria-level={3}><span>{children}</span></div>;
}

/** The System's standard Daily Quest warning line. The penalty is always a walk, never food restriction. */
export function PenaltyWarning() {
  return (
    <>
      <b>WARNING:</b> Failure to complete the daily quest will result in an appropriate <em>penalty</em>.
      <br />
      <span style={{ fontSize: 11.5 }}>(Penalty Zone: a 15-minute walk.)</span>
    </>
  );
}
