import { useId, useState, type DragEvent } from "react"
import { ImagePlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { downscale } from "@/lib/image"

type Props = {
  value: string | null
  onChange: (value: string | null) => void
  label: string
  className?: string
}

export function ImageDrop({ value, onChange, label, className }: Props) {
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)

  async function take(file: File | undefined) {
    if (!file) return
    try {
      setError(null)
      onChange(await downscale(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.")
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    void take(e.dataTransfer.files[0])
  }

  return (
    <div className={className}>
      {value ? (
        <figure className="relative overflow-hidden rounded-xl border bg-muted">
          <img src={value} alt={label} className="max-h-80 w-full object-contain" />
          <Button
            type="button"
            size="icon-sm"
            variant="secondary"
            aria-label="Remove image"
            onClick={() => onChange(null)}
            className="absolute top-2 right-2"
          >
            <X />
          </Button>
        </figure>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={cn(
            "flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
            over && "border-primary bg-primary/10",
          )}
        >
          <ImagePlus className="size-6 text-primary" aria-hidden />
          <span className="font-medium text-foreground">{label}</span>
          <span>Drop an image or click to choose</span>
          <input
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              void take(e.target.files?.[0])
              e.target.value = ""
            }}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
