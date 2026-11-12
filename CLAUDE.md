# FirstStep: notes for agents

## What this is
A browser-only single-page React app that helps students start big projects early. The student enters a project and due date, the app asks questions, the student writes their own pieces, picks one, runs a timer, and repeats until done. See `README.md` for the user-facing summary.

The app must never write the plan or suggest pieces. It only asks. No AI features.

## Commands (npm only, do not add pnpm or bun lockfiles)
- `npm run dev`: Vite dev server.
- `npm test`: `node --test src/lib/*.test.ts` (needs a Node version that runs TypeScript directly; built on Node 26).
- `npm run build`: `tsc -b && vite build`. The bundle is about 825 kB gzip, mostly the shaders and GSAP; Vite warns about chunk size.

## Layout
- `src/lib/state.ts`: the whole app state (`project`, `due`, `deliverable`, `pieces`, `planned`, `timer`), `step()`, the timer helpers, `load`/`save`. Tests in `state.test.ts`.
- `src/lib/gsap.ts`: import GSAP, ScrollTrigger, SplitText and `useGSAP` from here so plugins are registered once. Also `burst` (confetti) and `proximity` (letters react to the pointer).
- `src/components/`: `Hero`, `Marquee`, `Statement`, `HowItWorks`, `Excuses`, `Workbench` (the tool), `Focus` (timer overlay), `Background`, `Cursor`, `Preloader`, `spring.tsx` (Magnetic, Tilt, Count). `ui/` holds shadcn components (style `radix-nova`).
- `src/App.tsx`: state, saving, Lenis on the GSAP ticker, the scroll bar, `.reveal` and `.rise` scroll-ins.
- `legacy/workshop/`: the old "Prototype and Test" workshop app. Not compiled, not tested. `docs/figma-context.md` describes that old app.

## Things to know
- Data lives only in `localStorage` under `firststep.app.v1`. The app shows an alert when a save fails. Change the key if the state shape changes in a breaking way.
- Shaders run with `disableTelemetry`. Keep it that way: the footer promises nothing is sent anywhere.
- Colors are one sunrise ramp defined in `src/index.css`: `ink`, `dusk`, `hot`, `ember`, `sun`. Do not add hues outside it.
- Backgrounds: a section claims a sky with `data-scene="night|aurora|swirl|flow|dawn"`; `Background.tsx` shows the scene under the middle of the screen. Hidden scenes are moved off screen so their shader pauses.
- Astryx (`@astryxdesign/core`) supplies `Stepper` and `SegmentedControl`. Its theme colors headings and paragraphs; `index.css` resets that to `inherit` in the `base` layer. The `@layer` order line at the top of `index.css` must stay above the Tailwind import.
- Componentry is only used for `Flex` in the footer. Its own styles need `componentry/postcss`, which is not wired, and its types are mapped by hand in `tsconfig.app.json`.
- Animation must respect reduced motion: `MotionConfig reducedMotion="user"`, `MOTION_OK` media query for GSAP, still gradients instead of shaders, no custom cursor.
- Put `.reveal` on a wrapper, not on an element that also gets a spring or drag transform, or the two transforms fight.
- tsconfig uses `verbatimModuleSyntax` and `erasableSyntaxOnly`: use `import type`, no enums.

## Working rules
- Git: commit and push only when the user asks. Default branch is `main`. Commit identity is set in the local config (`singularityen`).
- Do not guess APIs, versions or package names. Verify against docs or the installed package.
- No emojis or em-dashes in code or copy unless the user asks.
- The Figma boards are read-only reference. Do not edit them.
