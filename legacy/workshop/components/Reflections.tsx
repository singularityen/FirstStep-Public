import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { setAt } from "@/lib/state"

const QUESTIONS = [
  "What went well about the testing process?",
  "What would have gone better?",
  "What are the next steps for the team?",
]

type Props = { value: string[]; onChange: (value: string[]) => void; done: number; total: number }

export function Reflections({ value, onChange, done, total }: Props) {
  const complete = done === total

  return (
    <div className="space-y-10">
      <div className="grid gap-6 md:grid-cols-3">
        {QUESTIONS.map((q, i) => (
          <Card key={q} className="reveal">
            <CardContent className="space-y-2 pt-6">
              <Label htmlFor={`reflection-${i}`} className="text-base text-pretty">
                {q}
              </Label>
              <Textarea
                id={`reflection-${i}`}
                rows={6}
                value={value[i]}
                onChange={(e) => onChange(setAt(value, i, e.target.value))}
              />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="reveal overflow-hidden border-none bg-gradient-to-br from-lilac/15 via-rose/10 to-ember/10">
        <CardContent className="p-8">
          <p className="text-5xl font-semibold tracking-tighter tabular-nums">
            {done}/{total}
          </p>
          <p className="mt-2 text-lg text-muted-foreground">
            {complete
              ? "Every step is filled in. Share what you learned with your class."
              : "steps filled in so far. Use the bar at the top to jump to what is left."}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
