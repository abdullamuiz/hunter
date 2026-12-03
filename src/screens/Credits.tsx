import { SystemWindow } from '@/components/SystemWindow';
import { DISCLAIMER } from '@/engine/guardrails';

export function CreditsScreen() {
  return (
    <>
      <SystemWindow tab="CREDITS">
        <h2>Exercise pose frames</h2>
        <p className="sub" style={{ marginTop: 6 }}>
          Frames from <a className="c-cyan" href="https://github.com/bryllim/workout-guide" target="_blank" rel="noreferrer">Workout Guide</a> by{' '}
          <a className="c-cyan" href="https://bryllim.com" target="_blank" rel="noreferrer">Bryl Lim</a>, licensed under{' '}
          <a className="c-cyan" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
          Some first-pose frames are adaptations of artwork from{' '}
          <a className="c-cyan" href="https://github.com/everkinetic/data" target="_blank" rel="noreferrer">Everkinetic</a> (CC BY-SA 4.0).
          Only the frames this app uses are included, unmodified. Licence and attribution files ship with them in <span className="mono">/exercises/</span>.
        </p>
        <h2 style={{ marginTop: 14 }}>Fonts</h2>
        <p className="sub" style={{ marginTop: 6 }}>Play, Manrope and Share Tech Mono from Google Fonts (github.com/google/fonts) — SIL Open Font License, self-hosted via Fontsource.</p>
        <h2 style={{ marginTop: 14 }}>Icons</h2>
        <p className="sub" style={{ marginTop: 6 }}>Material Symbols by Google (github.com/google/material-design-icons) — Apache License 2.0.</p>
        <h2 style={{ marginTop: 14 }}>Further reading</h2>
        <p className="sub" style={{ marginTop: 6 }}>
          The Form Coach links to free exercise guides on <a className="c-cyan" href="https://darebee.com" target="_blank" rel="noreferrer">DAREBEE</a>. No DAREBEE material is copied into the app;
          the animations and written cues are our own.
        </p>
        <h2 style={{ marginTop: 14 }}>Original work</h2>
        <p className="sub" style={{ marginTop: 6 }}>The emblem, gate, boss and raid names are original to Hunter Protocol. No franchise art, logos or characters are used. Third-party workout sites may be linked, never copied.</p>
      </SystemWindow>
      <p className="note">{DISCLAIMER}</p>
    </>
  );
}
