import { useEffect, useState } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const STOPS = [
  { id: "top", label: "Start" },
  { id: "say", label: "The idea" },
  { id: "how", label: "Four moves" },
  { id: "excuses", label: "Excuses" },
  { id: "bench", label: "Your project" },
]

export type Where = { active: string; top: "light" | "dark"; mid: "light" | "dark" }

// Which section is under the middle of the screen, and whether the sections under the
// top edge and the middle are light or dark, so fixed chrome can stay readable on every world.
export function useWhere() {
  const [where, setWhere] = useState<Where>({ active: "top", top: "dark", mid: "dark" })
  useEffect(() => {
    // Sheets overlap, so the last match in page order is the one on top.
    const at = (y: number) => {
      let hit: HTMLElement | undefined
      for (const el of document.querySelectorAll<HTMLElement>("main [data-tone], footer[data-tone]")) {
        const r = el.getBoundingClientRect()
        if (r.top <= y && r.bottom > y) hit = el
      }
      return hit
    }
    const tone = (el?: HTMLElement) => (el?.dataset.tone === "light" ? "light" : "dark")
    const read = () => {
      const mid = at(window.innerHeight / 2)
      const top = at(36)
      setWhere((was) => {
        const next: Where = { active: mid?.id || was.active, top: tone(top), mid: tone(mid) }
        return next.active === was.active && next.top === was.top && next.mid === was.mid ? was : next
      })
    }
    // Measure at most once per frame.
    let frame = 0
    const queue = () => (frame ||= requestAnimationFrame(() => ((frame = 0), read())))
    read()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
    }
  }, [])
  return where
}

// Dots down the right edge: where you are, and a way to jump.
export function Rail({ where }: { where: Where }) {
  return (
    <TooltipProvider delayDuration={0}>
      <nav
        aria-label="Sections"
        className={cn("fixed top-1/2 right-4 z-[60] hidden -translate-y-1/2 flex-col items-center gap-1 transition-colors duration-300 md:flex", where.mid === "light" ? "text-ink" : "text-white")}
      >
        {STOPS.map((s) => (
          <Tooltip key={s.id}>
            <TooltipTrigger asChild>
              <a href={`#${s.id}`} aria-label={s.label} aria-current={where.active === s.id ? "true" : undefined} className="group grid w-6 place-items-center py-1.5">
                <span className={cn("w-2 rounded-full bg-current transition-all duration-300 group-hover:w-3", where.active === s.id ? "h-8" : "h-2 opacity-50 group-hover:opacity-100")} />
              </a>
            </TooltipTrigger>
            <TooltipContent side="left">{s.label}</TooltipContent>
          </Tooltip>
        ))}
      </nav>
    </TooltipProvider>
  )
}
