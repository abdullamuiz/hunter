# Design System: Hunter Protocol (v3)

Visual reference: `prototype/index.html`. Two layers:
1. **App chrome = the "Hi" (Drops chat) palette**: slate navy surfaces, soft teal accents, cream active pills. Calm, friendly, everyday.
2. **System windows = holographic HUD**: every quest/gate/penalty/info panel is a glowing "System window" floating over the slate, as if the System is speaking.
**Everything is rounded.** No sharp corners or clip-path angles (HUD notches are drawn inside rounded frames).

## 1. Colour tokens (`src/styles/tokens.css`), single committed dark look
```css
:root {
  color-scheme: dark;
  /* App chrome (Hi palette) */
  --bg:#232a47; --bg-2:#1c2240; --card:#2b3355; --card-2:#323b62; --card-3:#3a4470;
  --border:#3d4773; --border-glow:#4f5b8f;
  --cream:#f2ede4;      /* active nav pill, light chips */
  --hi-teal:#6db3bf;    /* section labels, title line, chrome accents */
  /* System HUD */
  --hud-top:rgba(12,36,71,.93);  /* #0C2447 */
  --hud-bot:rgba(5,13,28,.93);   /* #050D1C */
  --hud-border:#22d3ee;          /* bright cyan frame */
  --hud-glow:#00a3ff;            /* outer glow */
  --hud-inner:#38bdf8;           /* inner glow, headers, bracket text */
  --hud-div:rgba(29,78,216,.55); /* #1D4ED8 dividers */
  --hud-acc:#67e8f9;             /* corner dots, top notch */
  --ice:#f0f9ff;                 /* body text — never pure white */
  /* Penalty / Red System */
  --pen-border:#ef4444; --pen-bg:#2a0808; --pen-text:#f87171;
  /* Semantic */
  --gold:#f7c948; --violet:#a084ff; --teal:#5fd4c4; --red:#ef4444;
  --text:#f0f9ff; --muted:#a9b4d6; --dim:#7480ab;
  /* Radius */
  --r-xs:8px; --r-sm:12px; --r-md:16px; --r-hud:18px; --r-lg:22px; --r-pill:999px;
}
body { background: radial-gradient(1000px 520px at 50% -10%, #313a63 0%, var(--bg) 60%) fixed, var(--bg); color: var(--text); }
```

## 2. Typography (self-hosted, all SIL OFL)
| Role | Font | Use |
|---|---|---|
| System / display | **Play** (400/700, Google Fonts) | HUD headers (QUEST INFO, PENALTY QUEST, GATE · E-RANK), rank letters, level number, big stats, section labels, **big headings (h2) and item names** in quest/gate/shop/counter lists. Labels 10–14px with letter-spacing 1.5–2.4px; headings 16–20px bold |
| Body / UI | **Manrope** 500–800 | quest names, buttons, descriptions, headings h2 (800) |
| Data | **Share Tech Mono** | counters `[30/40]`, timers, XP labels, System message lines |
Body ≥ 15px. Numbers `tabular-nums`.

## 3. The System window (core component)
- Background: vertical gradient `--hud-top → --hud-bot`; border 1.5px `--hud-border`; radius 18px.
- Glow: `box-shadow: 0 0 22px rgba(0,163,255,.32), inset 0 0 14px rgba(56,189,248,.26)`.
- Inner frame: `::after` inset 6px, 1px rgba(103,232,249,.22), radius 13px, with **4 corner dots** (`--hud-acc`, 4px).
- Top notch: `::before` centred bar (left/right 32%), 3px tall, `--hud-acc` with glow.
- **HUD header box**: centred, max 300px, 1.5px cyan border, radius 10px, radial inner glow; "!" in a 24px ice circle + Play title with cyan text-glow.
- `[Bracketed subtitle]` in Manrope 700 ice, then a divider (`--hud-div`).
- **Task rows**: 18px rounded checkbox, name left, `[x/y]` mono right, thin sky progress line; the first unfinished row is highlighted (sky border + royal-blue tint); done rows turn sky with a filled check.
- **Footer line**: centred 12px sky text ("Caution: incomplete daily goals trigger the Penalty Zone.").
- **Red variant** (Penalty Quest, Red Gates): gradient `rgba(58,12,14) → #2a0808`, border `#ef4444`, red glow, red dots/notch, footer `#f87171` ("Warning: rewards stay locked until you return.").
- Secondary windows use the same frame with a small Play tab label instead of the header box.

## 3b. Other signature elements
- **Emblem**: crescent moon + gold wave SVG (header 46px rounded square with rank badge; license 96px conic ring).
- **Portal ring**: conic cyan ring (Daily Quest %) / violet (Stealth hours).
- **Gate cards**: HUD mini-frames with rank orb. Normal = cyan orb, Red Gate = red card/orb, Instance = violet orb, Special (Job Change, Safe Zone, Double Dungeon) = gold orb. Sealed = 50% opacity + greyscale orb + "SEALED".
- **Bottom nav (Hi style)**: slate bar with 22px top radius; active tab = cream pill with navy text.
- **Skill web, shadow rows, rarity pills, attribute colours, overlays**: as in prototype (STR red, AGI teal, VIT gold, INT cyan, SEN violet).

## 4. Layout
- Mobile first; max content width 560px centred.
- Side gutter `max(16px, env(safe-area-inset-left))` / right equivalent; respect safe-area insets top/bottom (sticky header, fixed nav).
- Vertical rhythm 12/16/24px. Cards gap 14px.

## 5. Motion
- Tick: 150ms scale 0.96 → 1 + check draw.
- XP gain: floating "+20 XP" gold text rising 24px, fade 600ms.
- Level up: full-screen overlay, rounded panel scale-in, cyan glow pulse, "LEVEL UP" Play 28px.
- Boss defeated: HP bar drains, panel shake 200ms, gold loot card slides up.
- All motion disabled/reduced under `prefers-reduced-motion`.

## 6. Copy voice
System voice: short, uppercase labels, calm and firm. "[SYSTEM] Daily quests generated." / "[SYSTEM] One day missed. Shield used. Do not miss two." Never shaming.
