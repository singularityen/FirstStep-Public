import { motion } from "motion/react"
import { Check, ExternalLink, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ImageDrop } from "@/components/ImageDrop"
import { cn } from "@/lib/utils"
import { isHttpUrl, setAt, type Workshop } from "@/lib/state"

const SMART = [
  ["Specific", "One clear thing the prototype lets people do."],
  ["Measurable", "You can tell if a tester succeeded."],
  ["Achievable", "Your team can build it in the time you have."],
  ["Relevant", "It answers your personas' needs."],
  ["Time-based", "You know when it has to be ready to test."],
] as const

type Props = {
  value: Pick<Workshop, "smart" | "prototypeLink" | "prototypeNotes" | "screenshot">
  onChange: (patch: Partial<Workshop>) => void
}

export function Build({ value, onChange }: Props) {
  const link = value.prototypeLink.trim()
  const linkOk = isHttpUrl(link)

  return (
    <div className="space-y-12">
      <div className="reveal">
        <h3 className="mb-4 text-sm font-medium text-muted-foreground">Make your goal SMART. Tap each one your team agrees on.</h3>
        <div className="grid gap-3 sm:grid-cols-5">
          {SMART.map(([word, hint], i) => {
            const on = value.smart[i]
            return (
              <motion.button
                key={word}
                type="button"
                aria-pressed={on}
                whileTap={{ scale: 0.95 }}
                onClick={() => onChange({ smart: setAt(value.smart, i, !on) })}
                className={cn(
                  "group relative flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
                )}
              >
                <span className="text-4xl font-semibold tracking-tighter">{word[0]}</span>
                <span className="font-medium">{word}</span>
                <span className={cn("text-xs text-pretty", on ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {hint}
                </span>
                {on && <Check className="absolute top-3 right-3 size-4" aria-hidden />}
              </motion.button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card className="reveal">
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label htmlFor="proto-link">If you have a link to your prototype, paste it here</Label>
              <div className="flex gap-2">
                <Input
                  id="proto-link"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={value.prototypeLink}
                  onChange={(e) => onChange({ prototypeLink: e.target.value })}
                  aria-describedby={link && !linkOk ? "proto-link-hint" : undefined}
                />
                {linkOk && (
                  <Button asChild variant="outline">
                    <a href={link} target="_blank" rel="noreferrer noopener">
                      Open <ExternalLink />
                    </a>
                  </Button>
                )}
              </div>
              {link && !linkOk && (
                <p id="proto-link-hint" className="text-sm text-muted-foreground">
                  Links start with https:// or http://
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="proto-notes">Notes on your prototype</Label>
              <Textarea
                id="proto-notes"
                rows={5}
                value={value.prototypeNotes}
                onChange={(e) => onChange({ prototypeNotes: e.target.value })}
                placeholder="What does it do? What did you fake?"
              />
            </div>
            <div className="flex gap-3 rounded-xl border border-lilac/30 bg-lilac/10 p-4 text-sm">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-lilac" aria-hidden />
              <p className="text-pretty">AI tools might help you build your prototype.</p>
            </div>
          </CardContent>
        </Card>
        <ImageDrop
          className="reveal"
          label="Put a photo or screenshot of your prototype here"
          value={value.screenshot}
          onChange={(screenshot) => onChange({ screenshot })}
        />
      </div>
    </div>
  )
}
