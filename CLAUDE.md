# FirstStep: notes for agents

## What this is
A browser-only single-page React app (v5: the v3 site with the v4 planning tool) that helps students plan around their own distractions. The student enters a project and due date, marks which days are safe and what will distract them on the rest (one screen; unmarked days become not safe). On screen a safe day is called "Available" and a not-safe one "Busy"; the code and stored data keep `safe`, writes their own piece for each safe day with what could go wrong and what they would do (one screen), and a pre-mortem (picture the due date with it not done: what went wrong, what will you do now), then the app checks in on each safe day. On a planned day the student can run a 5, 10 or 15 minute timer on that day's piece; finishing it checks the day in as done. A piece can be paused with a reason (`paused` on the day, `pause`/`resume`); paused pieces skip check-ins, and the clock can run on any open piece (`openPieces`). The timer also has an "I got distracted" path, offered while it runs and when time is up; stopping for the day from it first asks a pre-mortem on that piece (`again`/`againDo` on the day, `stopDistracted`), then counts as a miss. `PauseForm` in `Workbench` is shared by the Test step, `Focus` and `CheckIn`. A miss asks what got in the way and sends them back to fix the plan, until they turn it in. See `README.md` for the user-facing summary.

The app must never write the plan or suggest pieces. It only asks. No AI features.

## Commands (npm only, do not add pnpm or bun lockfiles)
- `npm run dev`: Vite dev server.
- `npm test`: `node --test src/lib/*.test.ts` (needs a Node version that runs TypeScript directly; built on Node 26).
- `npm run build`: `tsc -b && vite build`. Main bundle about 600 kB gzip plus a 310 kB shader chunk loaded after first paint; Vite warns about chunk size.

## Layout
- `src/lib/state.ts`: the whole app state (`project`, `due`, `days` (each with `piece`, `risk`, `response`), `premortem`, `prevent`, `mapped`, `planned`, `turnedIn`, `timer`), `step()` (setup, days, plan, test, done), `begin`, `checkIn`, `pending`, the timer helpers, `load`/`save`. Days are local `yyyy-mm-dd` strings, compared as strings. Tests in `state.test.ts`.
- `src/lib/gsap.ts`: import GSAP, ScrollTrigger, SplitText and `useGSAP` from here so plugins are registered once. Also `burst` (square confetti).
- `src/components/`: `Hero` (with the QuickStart form), `Statement`, `Marquee` (the band), `HowItWorks` (accordion), `Excuses`, `Workbench` (the tool and the `Climb` staircase, one step per day), `CheckIn` (full-screen check-in; App opens it for past unanswered days, or when the student presses Check in), `Focus` (timer overlay; it takes priority over a check-in), `World`/`WorldStack`, `Rail`, `Cursor`, `Preloader`, `spring.tsx` (Magnetic, Count). `ui/` holds the shadcn Tooltip (style `radix-nova`).
- `src/lib/theme.ts`: the Astryx theme (`defineTheme`). Tokens are [light, dark] pairs; `CheckIn`, `Focus` and the footer reset button render in dark mode.
- `src/App.tsx`: state, saving, Lenis on the GSAP ticker, the header, the scroll bar, `.rise` headings (words climb in `steps(4)`), the footer staircase wordmark.
- `legacy/workshop/`: the old "Prototype and Test" workshop app. Not compiled, not tested. `docs/figma-context.md` describes that old app.

## Things to know
- The intro plays at most once every 15 hours across tabs (`localStorage` key `firststep.intro` holds when it last played); a hard reload replays it because it bypasses the do-nothing service worker in `public/sw.js` (see `introSeen` in `Preloader.tsx`).
- Data lives only in `localStorage` under `firststep.app.v4`. The app shows an alert when a save fails. Change the key if the state shape changes in a breaking way.
- Shaders run with `disableTelemetry`. Keep it that way: the footer promises nothing is sent anywhere.
- The page copy (hero, statement, band, four moves, excuses) is v3's. Only the tool section and the hero form behave like v4.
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
