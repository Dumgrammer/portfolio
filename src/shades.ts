import type { Accent } from "@/data"

/** Shade ramp per accent, for everything drawn as a small sprite. */
export const SHADES: Record<
  Accent,
  { base: string; dark: string; light: string }
> = {
  blue: { base: "#3f658c", dark: "#2c4966", light: "#7d9ab8" },
  red: { base: "#9a4a3c", dark: "#6f3329", light: "#c98374" },
  green: { base: "#4d7660", dark: "#365645", light: "#86a893" },
  yellow: { base: "#bd8d3e", dark: "#8b652a", light: "#deba78" },
}
