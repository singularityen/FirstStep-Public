# FirstStep: notes for agents

## What this is
A browser-only single-page React app that helps students start big projects early. The student enters a project and due date, the app asks questions, the student writes their own pieces, picks one, runs a timer, and repeats until done. See `README.md` for the user-facing summary.

The app must never write the plan or suggest pieces. It only asks. No AI features.

## Commands (npm only, do not add pnpm or bun lockfiles)
- `npm run dev`: Vite dev server.
- `npm test`: `node --test src/lib/*.test.ts` (needs a Node version that runs TypeScript directly; built on Node 26).
- `npm run build`: `tsc -b && vite build`. Main bundle about 600 kB gzip plus a 310 kB shader chunk loaded after first paint; Vite warns about chunk size.

## Layout
- `src/lib/state.ts`: the whole app state (`project`, `due`, `deliverable`, `pieces`, `planned`, `timer`), `step()`, the timer helpers, `load`/`save`. Tests in `state.test.ts`.
- `src/lib/gsap.ts`: import GSAP, ScrollTrigger, SplitText and `useGSAP` from here so plugins are registered once. Also `burst` (square confetti).
- `src/components/`: `Hero` (with the QuickStart form), `Statement`, `Marquee` (the band), `HowItWorks` (accordion), `Excuses`, `Workbench` (the tool and the `Climb` staircase), `Focus` (timer overlay), `World`/`WorldStack`, `Rail`, `Cursor`, `Preloader`, `spring.tsx` (Magnetic, Count). `ui/` holds the shadcn Tooltip (style `radix-nova`).
- `src/lib/theme.ts`: the Astryx theme (`defineTheme`). Tokens are [light, dark] pairs; `Focus` and the footer reset button render in dark mode.
- `src/App.tsx`: state, saving, Lenis on the GSAP ticker, the header, the scroll bar, `.rise` headings (words climb in `steps(4)`), the footer staircase wordmark.
- `legacy/workshop/`: the old "Prototype and Test" workshop app. Not compiled, not tested. `docs/figma-context.md` describes that old app.

## Things to know
- Data lives only in `localStorage` under `firststep.app.v1`. The app shows an alert when a save fails. Change the key if the state shape changes in a breaking way.
- Shaders run with `disableTelemetry`. Keep it that way: the footer promises nothing is sent anywhere.
- Colors (v3) are defined in `src/index.css`: `paper`, `chalk`, `steel`, `lead`, `slate`, `graphite`, and the one accent `pencil` (yellow). Do not add hues outside them. Font: Schibsted Grotesk (`@fontsource-variable`, bundled, no font requests).
- The motif is the stair step: `step-cut` (big notch, `--riser`/`--tread`) and `step-tip` (small notch, `--s`) in `index.css`. Square corners everywhere else.
- Backgrounds: every section puts `<World kind=... />` first inside a `relative isolate` section. `World.tsx` paints a flat fallback; the shader stack lives in `WorldStack.tsx`, loaded as its own chunk. The shaders library pauses canvases that are off screen.
- Sections mark `data-tone="light|dark"` so the header, rail and cursor pick a readable color (`useWhere` in `Rail.tsx`).
- Astryx (`@astryxdesign/core`) supplies Button, TextInput, DateInput, ProgressBar, Stepper and SegmentedControl, themed by `pencilTheme`. Its theme colors headings and paragraphs; `index.css` resets that to `inherit` in the `base` layer. The `@layer` order line at the top of `index.css` must stay above the Tailwind import.
- Componentry is only used for `Flex` in the footer. Its own styles need `componentry/postcss`, which is not wired, and its types are mapped by hand in `tsconfig.app.json`.
- Animation must respect reduced motion: `MotionConfig reducedMotion="user"`, `MOTION_OK` media query for GSAP, flat fills instead of shaders, no custom cursor.
- Never put a CSS `transition` on `transform` of an element GSAP animates: StrictMode reverts and re-runs the tween mid-transition and it records a wrong end value. Transition `translate` instead (Tailwind v4 `translate-*` uses that property).
- Dither shaders: put a black `SolidColor` inside the `Dither` under the shape, and keep `threshold` near 0.4; higher thresholds fill empty areas with dots.
- tsconfig uses `verbatimModuleSyntax` and `erasableSyntaxOnly`: use `import type`, no enums.

## Working rules
- Git: commit and push only when the user asks. Default branch is `main`. Commit identity is set in the local config (`singularityen`).
- Do not guess APIs, versions or package names. Verify against docs or the installed package.
- No emojis or em-dashes in code or copy unless the user asks.
- The Figma boards are read-only reference. Do not edit them.
