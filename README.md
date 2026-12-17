# First Step

A web app that helps students start big projects early and plan around their own distractions. The student names the project and its due date. The app lays out every day until then and asks which days they are available, and what keeps them busy on the others. Days left unmarked count as busy.

Then the student writes what they could finish on each available day, with what could go wrong and what they would do, and a pre-mortem ("Picture the due date. It isn't done. What went wrong?"). The app never writes the plan or suggests a piece, an obstacle or a fix.

On a planned day the student sets a 5, 10 or 15 minute timer on that day's piece. Finishing it checks the day in. If the timer ends first, the app offers 5 more minutes or asks for a smaller version of the piece. Some pieces can't be done yet, like when the student has to ask a teacher or a friend something first. The student pauses that piece and says what they are waiting for; it stops asking until they resume it, and meanwhile they can run the clock on another piece. If they get distracted mid-timer, the app asks what pulled them away, then they go back to it, pause the step, or stop for today. A day that passes without a check-in asks what got in the way, and the student fixes the plan and tries again until the project is turned in.

Everything a student types is saved in that browser's `localStorage` only. There is no server and no account.

## The page

One shape runs the whole design: the stair step from the name. It cuts the corners of the hero stage, the buttons and the pictures, draws the progress meter, and builds the footer wordmark.

1. **Hero**: the headline, and on a yellow stage cut like a step, the tool's first two questions (project and due date) with a live day count. Scrolling away opens the step until the yellow fills the screen.
2. **Statement**: "One piece, ten minutes, today." with three photographs set into the line; they open up as it scrolls in.
3. **Band**: a yellow band with a stepped top edge that speeds up and turns around with the scroll.
4. **Four moves**: four panels in one row, dark to yellow. On a wide screen the row holds still and each panel opens in turn as you scroll.
5. **Excuses**: a list you cross out. Each struck excuse shows its answer.
6. **Your project**: the tool itself. Every day before the due date is a step on a staircase: busy days dark, available days light, done days yellow. Then the full-screen timer and check-ins.

Every section has its own background shader that answers the pointer, drawn as a printing process rather than a glow: pencil-shading dither, square tiles, dot-grid paper, ruled paper, contour lines. The colors are paper white, graphite and pencil yellow, with two greys between. The typeface is Schibsted Grotesk.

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

Vite, React, TypeScript and Tailwind CSS. The controls (buttons, text and date fields, step indicator, timer-length switch, progress bar) and the theme come from Astryx; the section tooltips from shadcn/ui. GSAP (ScrollTrigger, SplitText), Lenis, Motion and React Spring handle animation and scrolling. Backgrounds use the `shaders` package. The buddy comes from [OriginKit](https://originkit.dev/avatars) and the footer row from Componentry.

The photographs are CC0 pictures from Wikimedia Commons, stored in `public/pics/` and credited in the footer.

Animations respect the system "reduce motion" setting.

The earlier "Prototype & Test" workshop app is kept, unbuilt, in `legacy/workshop/`.

## Run on an iPhone (sideload)

Works on iPhone (and iPad) with iOS 16 or newer. Tested on an iPhone 16e (iOS 27) and the iOS 26 and 27 simulators. The animated shader backgrounds need WebGPU (iOS 26 and newer); on older iOS they fall back to flat colors and everything else works the same. Portrait only on iPhone.

Needs a Mac with Xcode (from the App Store) and a cable to the phone.

1. `npm install`
2. `npm run ios` builds the site, copies it into the Xcode project and opens Xcode.
3. In Xcode: click the `App` project, then Signing & Capabilities, and pick your Apple ID as the Team. The bundle ID is `com.singularityen.firststep`; change it if Xcode says it is taken.
4. On the phone turn on Settings > Privacy & Security > Developer Mode, plug it in, pick it at the top of Xcode and press Run.
5. First launch: Settings > General > VPN & Device Management > trust your developer certificate.

A free Apple ID installs expire after 7 days (press Run again). Repeat step 2 after every web change.
