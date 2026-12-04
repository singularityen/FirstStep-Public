import { defineTheme } from "@astryxdesign/core/theme"

// The Astryx theme for First Step: graphite on paper, square corners, one face.
// Tuples are [light, dark]; the timer overlay renders in dark mode.
export const pencilTheme = defineTheme({
  name: "pencil",
  tokens: {
    "--color-accent": ["#1d1d20", "#ffc61a"],
    "--color-on-accent": ["#ffffff", "#1d1d20"],
    "--color-text-accent": ["#1d1d20", "#ffc61a"],
    "--color-icon-accent": ["#1d1d20", "#ffc61a"],
    "--color-text-primary": ["#1d1d20", "#ffffff"],
    "--color-text-secondary": ["#55555c", "#c9c9cd"],
    "--color-background-body": ["#ffffff", "#1d1d20"],
    "--color-background-surface": ["#ffffff", "#1d1d20"],
    "--color-background-card": ["#ffffff", "#34343b"],
    "--color-background-muted": ["#ececec", "#34343b"],
    "--color-background-popover": ["#ffffff", "#34343b"],
    "--color-background-inverted": ["#1d1d20", "#ffffff"],
    "--color-border": ["#c9c9cd", "#55555c"],
    "--color-border-emphasized": ["#1d1d20", "#ffffff"],
    "--radius-element": "0px",
    "--radius-container": "0px",
    "--radius-inner": "0px",
    "--radius-page": "0px",
  },
  typography: {
    scale: { base: 17, ratio: 1.25 },
    body: { family: "Schibsted Grotesk Variable", fallbacks: "system-ui, sans-serif" },
    heading: { weight: "bold" },
  },
  motion: { character: "crisp" },
  components: {
    button: { base: { fontWeight: "700" } },
  },
})
