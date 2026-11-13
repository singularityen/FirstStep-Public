import { useRef, useState } from "react"
import { motion, useInView } from "motion/react"
import { ArrowRight, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Magnetic } from "@/components/spring"
import { World } from "@/components/World"
import { cn } from "@/lib/utils"

const EXCUSES = [
  "I'll start tomorrow",
  "It's not due for weeks",
  "I work better under pressure",
  "I don't know where to begin",
  "It has to be perfect",
  "I need a whole free day",
  "I'm not in the mood",
]
const LOOKS = ["bg-ink text-white", "bg-white text-ink", "bg-cobalt text-white"]
const TILTS = [-6, 4, -3, 7, -5, 3, -8]

type Fling = { x: number; y: number }

// A pile of reasons to wait. Drag them around, or throw one hard enough and it
// leaves the page. Pressing one (click, Enter or Space) throws it too.
export function Excuses() {
  const area = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const [round, setRound] = useState(0)
  const [gone, setGone] = useState<Record<string, Fling>>({})
  const left = EXCUSES.length - Object.keys(gone).length
  const seen = useInView(area, { once: true, amount: 0.4 })

  // Send it 1600px along the direction it was moving.
  const toss = (text: string, vx: number, vy: number) => {
    const len = Math.hypot(vx, vy) || 1
    setGone((g) => ({ ...g, [text]: { x: (vx / len) * 1600, y: (vy / len) * 1600 } }))
  }

  return (
    <section id="excuses" data-tone="light" className="sheet px-5 py-28 text-ink md:px-10 md:py-40">
      <World kind="heat" />
      <h2 className="rise vel display text-[11vw] md:text-[6.2vw]">Throw out the excuses.</h2>
      <p aria-live="polite" className="mt-4 text-lg font-medium md:text-xl">
        {left ? `Grab one and fling it off the page. ${left} left.` : "All gone. Nothing left to say but go."}
      </p>

      <div ref={area} className="relative mt-10 flex min-h-[24rem] flex-wrap content-center items-center justify-center gap-4 rounded-[2rem] border-2 border-dashed border-ink/50 p-6 md:gap-6 md:p-12">
        {EXCUSES.map((text, i) => {
          const fly = gone[text]
          return (
            <motion.button
              key={round + text}
              type="button"
              aria-label={`Throw out: ${text}`}
              disabled={!!fly}
              data-cursor="Throw"
              drag={!fly}
              dragConstraints={area}
              dragElastic={0.5}
              whileDrag={{ scale: 1.12, zIndex: 10 }}
              whileHover={{ scale: 1.05 }}
              // They drop onto the page, one after another, the first time the pile scrolls into view.
              initial={{ y: -260, rotate: TILTS[i] * 5, opacity: 0 }}
              animate={fly ? { ...fly, rotate: 220, opacity: 0 } : seen ? { y: 0, rotate: TILTS[i], scale: 1, opacity: 1 } : undefined}
              transition={fly ? { duration: 0.7, ease: "easeOut" } : { type: "spring", stiffness: 220, damping: 13, delay: i * 0.07 }}
              onPointerDown={() => (dragged.current = false)}
              onDragStart={() => (dragged.current = true)}
              onDragEnd={(_, info) => Math.hypot(info.velocity.x, info.velocity.y) > 650 && toss(text, info.velocity.x, info.velocity.y)}
              onClick={() => {
                // A click that ends a drag is not a press.
                if (dragged.current) return void (dragged.current = false)
                toss(text, Math.random() - 0.5, -1)
              }}
              className={cn(
                "touch-none rounded-full px-6 py-4 text-xl font-bold select-none outline-none focus-visible:ring-4 focus-visible:ring-ink md:px-8 md:py-5 md:text-3xl",
                LOOKS[i % LOOKS.length],
                fly && "pointer-events-none",
              )}
            >
              {text}
            </motion.button>
          )
        })}

        {!left && (
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 grid place-content-center justify-items-center gap-5 text-center">
            <p className="display text-5xl md:text-7xl">So start.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Magnetic>
                <Button asChild className="h-14 rounded-full px-8 text-base font-bold" data-cursor="Go">
                  <a href="#bench">Open my project <ArrowRight /></a>
                </Button>
              </Magnetic>
              <Button variant="outline" className="h-14 rounded-full border-2 border-ink bg-transparent px-6 font-semibold text-ink hover:bg-ink hover:text-white" onClick={() => (setGone({}), setRound(round + 1))}>
                <RotateCcw /> Bring them back
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
