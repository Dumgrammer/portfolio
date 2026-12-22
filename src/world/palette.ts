import { rgb, type RGB } from "@/world/pixels"

export type Palette = {
  night: boolean
  sky: [number, RGB][]
  cloud: RGB
  orb: RGB
  /** Coastline tones, hazier the further away. */
  far: RGB
  mid: RGB
  near: RGB
  light: RGB
  window: RGB
  sea: [number, RGB][]
  glint: RGB
  foam: RGB
  deep: [number, RGB][]
  /** Per-channel light falling on the ship. */
  shipLight: RGB
}

export const DAY: Palette = {
  night: false,
  sky: [
    [0, rgb("#86adc6")],
    [0.55, rgb("#b9d0d8")],
    [0.85, rgb("#e6dcc8")],
    [1, rgb("#f1d3ae")],
  ],
  cloud: rgb("#eef0ea"),
  orb: rgb("#fff3d6"),
  far: rgb("#b3bfc3"),
  mid: rgb("#8fa3ae"),
  near: rgb("#5f7888"),
  light: rgb("#c6cdcb"),
  window: rgb("#7a909c"),
  sea: [
    [0, rgb("#a9b9b8")],
    [0.3, rgb("#5f8796")],
    [1, rgb("#264c62")],
  ],
  glint: rgb("#f6e6c8"),
  foam: rgb("#e9f1f0"),
  deep: [
    [0, rgb("#2f7186")],
    [0.35, rgb("#174a63")],
    [1, rgb("#0a2438")],
  ],
  shipLight: [1, 1, 1],
}

export const NIGHT: Palette = {
  night: true,
  sky: [
    [0, rgb("#070d1a")],
    [0.55, rgb("#111d35")],
    [0.85, rgb("#22314e")],
    [1, rgb("#3a4762")],
  ],
  cloud: rgb("#2a3854"),
  orb: rgb("#e8e6d6"),
  far: rgb("#26344f"),
  mid: rgb("#18243b"),
  near: rgb("#0d1626"),
  light: rgb("#33435f"),
  window: rgb("#e3b566"),
  sea: [
    [0, rgb("#2b3a56")],
    [0.3, rgb("#142238")],
    [1, rgb("#070e1b")],
  ],
  glint: rgb("#b9c4d2"),
  foam: rgb("#8fa3ba"),
  deep: [
    [0, rgb("#12304a")],
    [0.35, rgb("#0b1d31")],
    [1, rgb("#050c17")],
  ],
  shipLight: [0.5, 0.56, 0.68],
}
