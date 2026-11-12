# First Step

A web app that helps students start big projects early. The student names the project and its due date, and the app asks questions ("What do you need to turn in?", "What's the smallest piece you can do in 10 minutes?", "What could you finish today?"). It never writes the plan: every piece on the list is one the student typed.

Then the student picks one piece, sets a 5, 10 or 15 minute timer, and comes back. Finished pieces lead to the next one until the project is done. If the timer ends first, the app offers 5 more minutes or asks for a smaller version of the piece.

Everything a student types is saved in that browser's `localStorage` only. There is no server and no account.

## The page

1. **Hero**: the headline letters react to the pointer, and the buddy can be dragged.
2. **Questions marquee**: speeds up, reverses and leans with the scroll.
3. **Statement**: one sentence that lights up word by word.
4. **Four moves**: a pinned sideways scroll through the four steps.
5. **Excuses**: a pile of reasons to wait that can be dragged or thrown off the page.
6. **Your project**: the tool itself (name it, break it down, pick and time, done) and the full-screen timer.

The background is a different shader for each section and moves from night to sunrise down the page. The colors are one ramp: night indigo, violet, rose, orange, yellow.

## Run it

Built and tested on Node 26 with npm.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for the saved-state logic
npm run build    # type-check and production build into dist/
npm run preview  # serve the production build
```

## Stack

Vite, React, TypeScript, Tailwind CSS and shadcn/ui. GSAP (ScrollTrigger, SplitText, ScrambleText), Lenis, Motion and React Spring handle animation and scrolling. Backgrounds use the `shaders` package. The step indicator and timer-length switch come from Astryx, the buddy from [OriginKit](https://originkit.dev/avatars), and the footer row from Componentry.

Animations respect the system "reduce motion" setting.

The earlier "Prototype & Test" workshop app is kept, unbuilt, in `legacy/workshop/`.
