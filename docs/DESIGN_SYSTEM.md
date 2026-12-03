# Design System: Hunter Protocol (v3)

Visual reference: `prototype/index.html`. Two layers:
1. **App chrome = the "Hi" (Drops chat) palette**: slate navy surfaces, soft teal accents, cream active pills. Calm, friendly, everyday.
2. **System windows = holographic HUD**: every quest/gate/penalty/info panel is a glowing "System window" floating over the slate, as if the System is speaking.
**Everything is rounded.** No sharp or chamfered corners. System windows add glowing light rails and a top notch inside their rounded frame.

## 1. Colour tokens (`src/styles/tokens.css`): two themes
The source of truth is `src/styles/tokens.css`; this section is the summary.

- **Dark · Reef** (default, `:root`). Deep navy surfaces (`--bg #1f2e43`, `--card #283a52`) with the Reef accents
  `#0B749C` (deep teal: HUD glow, gradients), `#1FBAC0` (teal: frames, primary, `--cyan`) and `#61D3AB` (mint: `--teal`, `--ok`, rank D).
  `#9CEE8D` from the Reef set is **not** used (owner's choice). Text `#effcfc`, muted `#a6bfcd`.
- **Light · Glacier** (`html[data-theme="light"]`). Glacier Mist `#EAF4F7` background, white cards, Tech Teal `#32C7C7`
  for frames and the primary button, and `#0B749C` for accent text, headings, rails and the active nav pill. Body text `#0b2d3c`.
  Semantic colours are darkened for contrast on light (gold `#a96a06`, violet `#6a4cd6`, ok `#0d8a70`, red `#d42a3b`).
  Neon text glows are removed in light; windows get a soft drop shadow instead.
- **Penalty Zone.** Dark stays exactly as before (red on near-black). Light gets crimson on rose
  (`html[data-theme="light"][data-zone="penalty"]`): rose background, crimson frames, red primary button, red nav pill.
- **Tints.** Every translucent colour is written `rgb(var(--c-<name>) / a)`. The `--c-*` tokens hold RGB channels and switch with the theme.
- **Rank hues.** `--rank-E … --rank-M` per theme; `RANK_HUE` in `HunterFigure.tsx` points at them.
- **Figures.** SVG fills use `--fig-*` (body gradient, far limbs, props, eyes, flame, fault red). Gradient stops set colour through `style`, not the attribute.
- **Not themed on purpose.** The launch splash and the HP badge are always the dark brand look. Guild colours are a user choice.

**Switching.** The preference is `dark | light | auto` in localStorage `hp-theme` (a device setting, not synced). An inline script in
`index.html` sets `data-theme` before first paint, so there is no flash. Auto follows `prefers-color-scheme` live.
Where the user switches:
- QUICK SETTINGS, from the corner handle (bottom-right, above the tab bar; tucks away while scrolling and after 3.5 s idle);
- Dark / Light / Auto on the first onboarding step;
- Settings → APPEARANCE.

## 2. Typography (self-hosted, all SIL OFL)
| Role | Font | Use |
|---|---|---|
| System / display | **Play** (400/700, Google Fonts) | HUD headers (QUEST INFO, PENALTY QUEST, GATE · E-RANK), rank letters, level number, big stats, section labels, **big headings (h2) and item names** in quest/gate/shop/counter lists. Labels 10–14px with letter-spacing 1.5–2.4px; headings 16–20px bold |
| Body / UI | **Manrope** 500–800 | quest names, buttons, descriptions, headings h2 (800) |
| Data | **Share Tech Mono** | counters `[30/40]`, timers, XP labels, System message lines |
Body ≥ 15px. Numbers `tabular-nums`.

## 3. The System window (core component)
- Frame: rounded (18px), 1.5px `--w-edge` border (cyan; red variant `#ff6b6b`), near-black navy fill (`--w-top → --w-bot`), outer glow `box-shadow`. `::after` draws three light rails: left, right and a centred top notch (`--w-rail`). Overlays and sheets skip the rails because they scroll.
- HUD header boxes are rounded too (10px).
- **HUD header**: a 44px box holding the "!" circle, then a title box; Play 700, 16px, letter-spacing 3px, ice text with a cyan glow.
- `[Bracketed System message]` in Manrope ice, e.g. `[Daily Quest: Preparation to Become Powerful has arrived.]`, then a divider.
- **GOAL** heading (Play 700, double underline, sky glow) above quest counters.
- **WARNING line** in the footer: "WARNING" in glowing sky, "penalty" in glowing red, plus the plain Penalty Zone explanation.
- **Glow text keeps its meaning colour**: counters sky, done green (`--ok`) with a tick, penalty red, gold for gold, each attribute its own colour. Never colour alone.
- **Task rows**: 18px rounded checkbox, name left, `[x/y]` mono right, thin sky progress line; the first unfinished row is highlighted (sky border + royal-blue tint); done rows turn green (`--ok`) with a filled check.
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
