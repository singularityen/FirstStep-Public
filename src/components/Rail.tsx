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
// top edge and the middle are light or dark, so fixed chrome stays readable on every world.
export function useWhere() {
  const [where, setWhere] = useState<Where>({ active: "top", top: "light", mid: "light" })
  useEffect(() => {
    // Pinned sections and the band overlap their neighbours, so the last match in page order wins.
    const at = (y: number) => {
      let hit: HTMLElement | undefined
      for (const el of document.querySelectorAll<HTMLElement>("main [data-tone], footer[data-tone]")) {
        const r = el.getBoundingClientRect()
        if (r.top <= y && r.bottom > y) hit = el
      }
      return hit
    }
    const tone = (el?: HTMLElement) => (el?.dataset.tone === "dark" ? "dark" : "light")
    const read = () => {
      const mid = at(window.innerHeight / 2)
      const top = at(36)
      setWhere((was) => {
        const next: Where = { active: (mid?.id && STOPS.some((s) => s.id === mid.id) ? mid.id : "") || was.active, top: tone(top), mid: tone(mid) }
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

// A small staircase down the right edge: one tread per section, the current one in yellow.
export function Rail({ where }: { where: Where }) {
  const at = STOPS.findIndex((s) => s.id === where.active)
  return (
    <TooltipProvider delayDuration={0}>
      <nav aria-label="Sections" className={cn("fixed top-1/2 right-4 z-[60] hidden -translate-y-1/2 flex-col items-end gap-1.5 transition-colors duration-300 md:flex", where.mid === "dark" ? "text-paper" : "text-graphite")}>
        {STOPS.map((s, i) => (
          <Tooltip key={s.id}>
            <TooltipTrigger asChild>
              <a href={`#${s.id}`} aria-label={s.label} aria-current={i === at ? "true" : undefined} className="group grid h-4 place-items-center justify-items-end">
                <span
                  className={cn("block h-1.5 transition-[width,background-color] duration-300 group-hover:w-9", i === at ? "w-9 bg-pencil" : i < at ? "bg-current" : "bg-current opacity-40")}
                  style={i === at ? undefined : { width: `${0.5 + i * 0.35}rem` }}
                />
              </a>
            </TooltipTrigger>
            <TooltipContent side="left">{s.label}</TooltipContent>
          </Tooltip>
        ))}
      </nav>
    </TooltipProvider>
  )
}
