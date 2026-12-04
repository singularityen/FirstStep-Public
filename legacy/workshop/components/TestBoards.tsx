import { useEffect, useRef, type RefObject } from "react"
import { motion, useDragControls, useMotionValue } from "motion/react"
import { GripVertical, Lightbulb } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ImageDrop } from "@/components/ImageDrop"
import { cn } from "@/lib/utils"
import { setAt, type Sticky, type TestBoard } from "@/lib/state"

const PREDICTIONS = [
  "What do you predict will happen?",
  "What evidence will you collect?",
  "What evidence would make you change your prediction?",
]

const TIPS = [
  "People are bad at predicting what they would do in a hypothetical situation.",
  "Look for evidence that you are wrong.",
  "Don't make it, fake it.",
]

const COLORS = ["bg-sand", "bg-rose", "bg-lilac"]

type StickyProps = {
  value: Sticky
  index: number
  color: string
  boardRef: RefObject<HTMLDivElement | null>
  onChange: (value: Sticky) => void
}

function StickyNote({ value, index, color, boardRef, onChange }: StickyProps) {
  const controls = useDragControls()
  const x = useMotionValue(value.x)
  const y = useMotionValue(value.y)

  // Follow outside changes such as Reset.
  useEffect(() => {
    x.set(value.x)
    y.set(value.y)
  }, [value.x, value.y, x, y])

  // shortcut: offsets are saved in px from the note's grid slot, so a big window resize can push a note off its board; store fractions of the board size if that bites.
  return (
    <motion.div
      drag
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={boardRef}
      style={{ x, y }}
      whileDrag={{ scale: 1.05, rotate: -2, zIndex: 10, boxShadow: "0 20px 40px rgb(0 0 0 / 0.4)" }}
      onDragEnd={() => onChange({ ...value, x: x.get(), y: y.get() })}
      className={cn("relative flex aspect-square flex-col rounded-lg p-2 text-neutral-900 shadow-md", color)}
    >
      <button
        type="button"
        aria-label={`Drag observation ${index + 1} to move it`}
        onPointerDown={(e) => controls.start(e)}
        className="flex h-6 cursor-grab touch-none items-center justify-center self-end rounded text-neutral-900/60 hover:text-neutral-900 active:cursor-grabbing"
      >
        <GripVertical className="size-4" aria-hidden />
      </button>
      <textarea
        aria-label={`Observation ${index + 1}`}
        value={value.text}
        onChange={(e) => onChange({ ...value, text: e.target.value })}
        placeholder="One observation per sticky"
        className="flex-1 resize-none bg-transparent px-1 text-sm leading-snug outline-none placeholder:text-neutral-900/50"
      />
    </motion.div>
  )
}

function Board({ n, value, onChange }: { n: number; value: TestBoard; onChange: (value: TestBoard) => void }) {
  const boardRef = useRef<HTMLDivElement>(null)
  const filled = value.stickies.filter((s) => s.text.trim()).length

  return (
    <Card className="reveal">
      <CardHeader>
        <CardTitle>Test {n}</CardTitle>
        <CardAction>
          <Badge variant={filled === 6 ? "default" : "secondary"} className="tabular-nums">
            {filled}/6 observations
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ImageDrop
          className="mb-4"
          label={`Photo from test ${n}`}
          value={value.media}
          onChange={(media) => onChange({ ...value, media })}
        />
        <div ref={boardRef} className="dot-grid grid grid-cols-2 gap-3 rounded-xl border border-dashed p-3 sm:grid-cols-3">
          {value.stickies.map((s, i) => (
            <StickyNote
              key={i}
              index={i}
              value={s}
              color={COLORS[i % COLORS.length]}
              boardRef={boardRef}
              onChange={(next) => onChange({ ...value, stickies: setAt(value.stickies, i, next) })}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

type Props = {
  predictions: string[]
  tests: TestBoard[]
  onChange: (patch: { predictions?: string[]; tests?: TestBoard[] }) => void
}

export function TestBoards({ predictions, tests, onChange }: Props) {
  return (
    <div className="space-y-12">
      <div className="grid gap-8 md:grid-cols-[1fr_20rem]">
        <div className="reveal space-y-5">
          {PREDICTIONS.map((q, i) => (
            <div key={q} className="space-y-2">
              <Label htmlFor={`prediction-${i}`}>{q}</Label>
              <Textarea
                id={`prediction-${i}`}
                rows={2}
                value={predictions[i]}
                onChange={(e) => onChange({ predictions: setAt(predictions, i, e.target.value) })}
              />
            </div>
          ))}
        </div>
        <ul className="reveal space-y-3">
          {TIPS.map((tip) => (
            <li key={tip} className="flex gap-3 rounded-2xl border border-sand/25 bg-sand/10 p-4 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />
              <span className="text-pretty">{tip}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {tests.map((t, i) => (
          <Board key={i} n={i + 1} value={t} onChange={(next) => onChange({ tests: setAt(tests, i, next) })} />
        ))}
      </div>
    </div>
  )
}
