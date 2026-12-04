import type { PointerEvent, ReactNode } from "react"
import { animated, to, useSpring } from "@react-spring/web"
import { useReducedMotion } from "motion/react"
import { Shuffle } from "lucide-react"
import { Avatar } from "@originkit/avatars/react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AVATAR_STYLES, setAt, type Persona } from "@/lib/state"

function TiltCard({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  const [{ rx, ry, s }, api] = useSpring(() => ({ rx: 0, ry: 0, s: 1, config: { tension: 300, friction: 22 } }))

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    api.start({ rx: -py * 10, ry: px * 10, s: 1.02 })
  }

  return (
    <animated.div
      onPointerMove={onMove}
      onPointerLeave={() => api.start({ rx: 0, ry: 0, s: 1 })}
      style={{
        transform: to([rx, ry, s], (x, y, z) => `perspective(800px) rotateX(${x}deg) rotateY(${y}deg) scale(${z})`),
      }}
      className="h-full will-change-transform"
    >
      <Card className="h-full p-5">
        {children}
      </Card>
    </animated.div>
  )
}

type Props = { value: Persona[]; onChange: (value: Persona[]) => void }

export function Team({ value, onChange }: Props) {
  const update = (i: number, patch: Partial<Persona>) => onChange(setAt(value, i, { ...value[i], ...patch }))

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {value.map((p, i) => (
        <li key={i} className="reveal">
          <TiltCard>
            <div className="mb-5 flex items-start justify-between">
              <div className="overflow-hidden rounded-2xl bg-muted">
                <Avatar
                  name={p.name.trim() || `persona ${i + 1}`}
                  style={AVATAR_STYLES[p.style % AVATAR_STYLES.length]}
                  size={96}
                />
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Change avatar style for persona ${i + 1}`}
                    onClick={() => update(i, { style: p.style + 1 })}
                  >
                    <Shuffle />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Change style</TooltipContent>
              </Tooltip>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`persona-name-${i}`}>Name</Label>
                <Input
                  id={`persona-name-${i}`}
                  value={p.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  placeholder="Persona name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`persona-need-${i}`}>What do they need?</Label>
                <Textarea
                  id={`persona-need-${i}`}
                  value={p.need}
                  onChange={(e) => update(i, { need: e.target.value })}
                  placeholder="Their goal or problem in one sentence"
                  rows={3}
                />
              </div>
            </div>
          </TiltCard>
        </li>
      ))}
    </ul>
  )
}
