import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

const COLUMNS = 5
const YELLOW = "#ffc61a"
const STEEL = "#c9c9cd"

// The name first, then what a student actually does with the tool. They name the project (and fix
// a typo, like anyone), sit on the next question a moment too long, write the one piece they can do
// today and mark it, and the ten-minute clock starts: 10:00, then 9:59. That tick is the point.
// Changes are hard cuts, the way a real screen changes, not fades. Then the paper lifts away in
// columns like a staircase. Only runs when motion is allowed (App skips it otherwise).

// A key: type a character, or "<" to delete one. `wait` is the pause before it, in seconds.
type Key = { key: string; wait: number }

// Human rhythm: quick inside a word, a beat at spaces, a longer stall where you'd think.
function keys(text: string, first = 0): Key[] {
  return [...text].map((key, i) => ({ key, wait: i === 0 ? first : key === " " ? 0.13 : 0.035 + ((i * 7) % 5) * 0.01 }))
}

const PROJECT: Key[] = [...keys("History esa", 0.3), { key: "y", wait: 0.05 }, { key: "<", wait: 0.32 }, { key: "<", wait: 0.06 }, ...keys("say").map((k, i) => ({ ...k, wait: i ? k.wait : 0.1 }))]
const PIECE: Key[] = [...keys("Find three", 0.75), ...keys(" sources")]

// The clock's readings, right-aligned to five characters, and for each character position the
// run of characters it shows in turn.
const TICKS = ["10:00", "9:59", "9:58", "9:57"].map((s) => s.padStart(5, " "))
const REELS = [0, 1, 2, 3, 4].map((p) => TICKS.map((s) => s[p]).filter((c, i, a) => i === 0 || c !== a[i - 1]))

// The intro plays at most once every 15 hours, across all tabs: new tabs and reloads skip it. A
// hard reload (Ctrl+Shift+R) bypasses the service worker (public/sw.js), so the page has no
// controller and the intro plays again. Only a timestamp, kept in this browser; nothing is sent.
const SEEN = "firststep.intro"
const AGAIN_AFTER = 15 * 60 * 60 * 1000
export function introSeen() {
  try {
    const recent = Date.now() - Number(localStorage.getItem(SEEN)) < AGAIN_AFTER
    return recent && (!("serviceWorker" in navigator) || !!navigator.serviceWorker.controller)
  } catch {
    return false
  }
}

export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const timeline = useRef<gsap.core.Timeline>(null)
  useGSAP(
    () => {
      try {
        localStorage.setItem(SEEN, String(Date.now()))
      } catch {
        // Storage blocked: the intro just plays every time.
      }
      const tl = (timeline.current = gsap.timeline({ onComplete: onDone }))
      const type = (target: string, script: Key[]) => {
        const el = root.current!.querySelector<HTMLElement>(target)!
        let text = ""
        for (const { key, wait } of script) {
          tl.call(() => {
            text = key === "<" ? text.slice(0, -1) : text + key
            el.textContent = text
          }, [], `+=${wait}`)
        }
      }
      // The caret blinks in hard on/off steps, like a real one.
      const blink = gsap.to(".pre-caret", { autoAlpha: 0, duration: 0.53, ease: "steps(1)", repeat: -1, yoyo: true })
      // Out of the layout until they appear.
      gsap.set([".pre-a", ".pre-b", ".pre-clock"], { display: "none" })

      // 0. The name. It sits where the site's header logo sits, at the logo's size. Measured there
      // with its full text, it starts out moved to the middle of the screen and scaled up, the
      // step glyph stamps down, and the name is typed after it. Then it slides up into the
      // logo's place and stays there as the header while the rest plays.
      const name = root.current!.querySelector<HTMLElement>(".pre-name")!
      const r = name.getBoundingClientRect()
      const big = Math.min((window.innerWidth * 0.62) / r.width, (window.innerHeight * 0.28) / r.height)
      gsap.set(name, { x: window.innerWidth / 2 - (r.left + r.width / 2), y: window.innerHeight / 2 - (r.top + r.height / 2), scale: big, transformOrigin: "50% 50%" })
      gsap.set(".pre-glyph", { autoAlpha: 0 })
      root.current!.querySelector(".pre-name-text")!.textContent = ""
      tl.set(".pre-glyph", { autoAlpha: 1 }, 0.35)
        .fromTo(".pre-glyph", { scale: 1.5 }, { scale: 1, duration: 0.18, ease: "power4.in" }, "<")
      type(".pre-name-text", keys("First Step", 0.3))
      tl.set(".pre-name .pre-caret", { display: "none" }, "+=0.5")
        // force3D off: a 2D transform keeps the big text sharp instead of a blurry scaled layer.
        .to(name, { x: 0, y: 0, scale: 1, duration: 0.65, ease: "power4.inOut", force3D: false }, "+=0.1")

      // 1. The project. The question is just there, like a form is.
      tl.set(".pre-a", { display: "block" }, "+=0.15")
      type(".pre-a-text", PROJECT)

      // 2. The question that's harder to answer. The first answer goes grey.
      tl.set(".pre-a", { color: STEEL }, "+=0.35")
        .set(".pre-a .pre-caret", { display: "none" }, "<")
        .set(".pre-b", { display: "block" }, "<")
      type(".pre-b-text", PIECE)

      // 3. The piece gets marked with a highlighter: this is the one.
      tl.set(".pre-b .pre-caret", { display: "none" }, "+=0.25")
        .to(".pre-b-text", { backgroundSize: "100% 0.42em", duration: 0.4, ease: "power1.inOut" })

      // 4. The clock. It holds at 10:00 for a breath, then counts down in real seconds. Only the
      // digits that change move, all together: each one's reel rolls down, the new digit coming in
      // from above. The leading 1 of 10 rolls away and its slot closes in the same time.
      const reels = gsap.utils.toArray<HTMLElement>(".pre-reel")
      const shown = REELS.map(() => 0)
      reels.forEach((r, p) => gsap.set(r, { yPercent: (-100 * (REELS[p].length - 1)) / REELS[p].length }))
      tl.set(".pre-clock", { display: "flex" }, "+=0.3")
        .from(".pre-clock", { yPercent: 30, autoAlpha: 0, duration: 0.5, ease: "power3.out" }, "<")
        .addLabel("run", "+=0.9")
      for (let t = 1; t < TICKS.length; t++) {
        for (let p = 0; p < 5; p++) {
          if (TICKS[t][p] === TICKS[t - 1][p]) continue
          const n = REELS[p].length
          const at = `run+=${t - 1}`
          tl.to(reels[p], { yPercent: (-100 * (n - 1 - ++shown[p])) / n, duration: 0.55, ease: "power3.inOut" }, at)
          if (TICKS[t][p] === " ") tl.to(reels[p].parentElement, { width: 0, duration: 0.55, ease: "power3.inOut" }, at)
        }
      }

      // 5. Off it goes: the words lift away, the paper goes up in columns over a layer of pencil
      // yellow, and the yellow follows a beat behind.
      // Skip jumps here, so a skipped intro still leaves the same way.
      tl.addLabel("exit", "+=0.4")
        .call(() => blink.kill(), [], "exit")
        .set(".pre-skip", { pointerEvents: "none" }, "exit")
        .to([".pre-content", ".pre-skip"], { yPercent: -10, autoAlpha: 0, duration: 0.35, ease: "power2.in" }, "exit")
        .to(".pre-col", { yPercent: -100, duration: 0.7, stagger: 0.07, ease: "power4.inOut" }, "-=0.1")
        .to(".pre-under", { yPercent: -100, duration: 0.7, stagger: 0.07, ease: "power4.inOut" }, "<0.2")
    },
    { scope: root },
  )
  const caret = <span className="pre-caret ml-[0.04em] inline-block h-[0.78em] w-[0.07em] translate-y-[0.06em] bg-current" />
  return (
    <div ref={root} className="fixed inset-0 z-[90]">
      {/* Two layers of columns: pencil yellow underneath, paper on top. A hair of overlap so no
          seam shows between columns while they stand still. */}
      <div aria-hidden className="absolute inset-0 flex">
        {Array.from({ length: COLUMNS }, (_, i) => (
          <div key={i} className="pre-under -mr-px flex-1 bg-pencil" />
        ))}
      </div>
      <div aria-hidden className="absolute inset-0 flex">
        {Array.from({ length: COLUMNS }, (_, i) => (
          <div key={i} className="pre-col -mr-px flex-1 bg-paper" />
        ))}
      </div>
      {/* Small and in the empty top-right corner, level with the name, so it covers nothing. */}
      <button
        type="button"
        onClick={() => timeline.current?.seek("exit")}
        className="pre-skip absolute top-0 right-0 z-10 px-5 py-5 text-sm font-semibold text-lead hover:text-graphite focus-visible:text-graphite md:px-10"
      >
        Skip
      </button>
      <div aria-hidden className="pre-content relative flex h-full flex-col justify-end gap-8 px-5 pb-10 text-graphite md:px-10 md:pb-14">
        {/* The name, laid out exactly like the header logo in App (same padding, size, glyph). */}
        <div className="absolute top-0 left-0 px-5 py-5 md:px-10">
          <p className="pre-name flex items-center gap-2 text-xl font-extrabold tracking-tight whitespace-nowrap">
            <svg viewBox="0 0 20 20" className="pre-glyph size-5 fill-current">
              <path d="M0 20V10h10V0h10v20z" />
            </svg>
            <span>
              <span className="pre-name-text">First Step</span>
              {caret}
            </span>
          </p>
        </div>
        <div className="pre-a">
          <p className="text-base font-semibold md:text-lg">What's the project?</p>
          <p className="display mt-2 text-[11vw] md:text-[6vw]">
            <span className="pre-a-text" />
            {caret}
          </p>
        </div>
        <div className="pre-b">
          <p className="text-base font-semibold md:text-lg">What could you finish today?</p>
          <p className="display mt-2 text-[11vw] md:text-[6vw]">
            {/* The highlighter is the text's own background, so it follows the letters exactly. */}
            <span
              className="pre-b-text"
              style={{ backgroundImage: `linear-gradient(${YELLOW}, ${YELLOW})`, backgroundRepeat: "no-repeat", backgroundPosition: "0 88%", backgroundSize: "0% 0.42em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}
            />
            {caret}
          </p>
        </div>
        {/* One clipped slot per character. Each holds a reel of the characters it shows, last on
            top, so rolling the reel down brings the next one in from above. */}
        <p className="pre-clock display flex self-end text-[30vw] leading-none tabular-nums md:text-[19vw]">
          {REELS.map((reel, p) => (
            <span key={p} className="block h-[1em] overflow-hidden">
              <span className="pre-reel block">
                {[...reel].reverse().map((c, i) => (
                  <span key={i} className="block h-[1em] whitespace-pre">
                    {c}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}
