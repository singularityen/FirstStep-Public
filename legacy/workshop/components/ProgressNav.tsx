import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { animated, useSpring } from "@react-spring/web"
import { Check, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { SectionId } from "@/lib/state"

const LINKS: [SectionId, string][] = [
  ["gate", "Idea"],
  ["team", "Team"],
  ["build", "Build"],
  ["test", "Test"],
  ["reflect", "Reflect"],
]

type Props = {
  active: SectionId | null
  sections: Record<SectionId, number>
  percent: number
  onReset: () => void
}

export function ProgressNav({ active, sections, percent, onReset }: Props) {
  const [armed, setArmed] = useState(false)
  const { n } = useSpring({ n: percent, config: { tension: 170, friction: 26 } })

  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])

  return (
    <nav
      aria-label="Workshop steps"
      className="fixed top-3 left-1/2 z-50 w-[min(100%-1.5rem,52rem)] -translate-x-1/2 rounded-2xl border bg-background/70 px-2 py-2 shadow-lg backdrop-blur-xl"
    >
      <div className="flex items-center gap-1">
        <a href="#top" className="hidden px-3 text-sm font-semibold tracking-tight sm:block">
          P&amp;T
        </a>
        <ul className="flex flex-1 items-center gap-0.5 overflow-x-auto">
          {LINKS.map(([id, label]) => {
            const pct = Math.round(sections[id] * 100)
            const isActive = active === id
            return (
              <li key={id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={`#${id}`}
                      aria-current={isActive ? "step" : undefined}
                      className={cn(
                        "relative flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition-colors",
                        isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 -z-10 rounded-xl bg-primary"
                          transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                        />
                      )}
                      {pct === 100 && <Check className="size-3.5" aria-hidden />}
                      {label}
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>{pct}% done</TooltipContent>
                </Tooltip>
              </li>
            )
          })}
        </ul>
        <animated.span className="w-11 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
          {n.to((v) => `${Math.round(v)}%`)}
        </animated.span>
        <Button
          type="button"
          size="sm"
          variant={armed ? "destructive" : "ghost"}
          onClick={() => {
            if (armed) {
              setArmed(false)
              onReset()
            } else setArmed(true)
          }}
          aria-label={armed ? "Confirm: clear all workshop answers" : "Reset workshop"}
        >
          <RotateCcw />
          <span className="hidden sm:inline">{armed ? "Confirm" : "Reset"}</span>
        </Button>
      </div>
      <Progress value={percent} className="mt-2 h-1" aria-label={`${percent}% of the workshop done`} />
    </nav>
  )
}
