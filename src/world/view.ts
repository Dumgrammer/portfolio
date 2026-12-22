import { clamp } from "@/world/pixels"
import type { View } from "@/world/turn"

/** A point on screen. `zoom` is the size of things there; the ship is at 1. */
export type Spot = { x: number; y: number; zoom: number }

/**
 * Where things on the water appear. Everything outside the ship goes through
 * here, so the coast, the buoys, and the waves all move together when the ship
 * sails or the view turns. Positions are relative to the ship: `along` runs
 * towards its bow, `side` towards a viewer watching it side-on.
 */
export class WaterView {
  private cos = 1
  private sin = 0
  /** Distance from the viewer to the ship. */
  private reach = 260
  /** Where the ship is. */
  x = 0
  waterline = 0
  horizon = 0

  aim(view: View, turn: number, x: number, waterline: number, horizon: number) {
    this.cos = Math.cos(view.yaw)
    this.sin = Math.sin(view.yaw)
    this.reach = 260 - 100 * turn
    this.x = x
    this.waterline = waterline
    this.horizon = horizon
  }

  /** Null when it is behind the viewer, or right in front of their face. */
  spot(along: number, side: number): Spot | null {
    const away = along * this.sin - side * this.cos
    const depth = this.reach + away
    if (depth < this.reach * 0.3) return null
    const zoom = this.reach / depth
    return {
      x: this.x + (along * this.cos + side * this.sin) * zoom,
      y: this.row(zoom),
      zoom,
    }
  }

  row = (zoom: number) => this.horizon + (this.waterline - this.horizon) * zoom

  /** What lies on the water at a pixel; the reverse of `spot`. */
  under(y: number) {
    const zoom = (y - this.horizon) / (this.waterline - this.horizon)
    const away = this.reach / zoom - this.reach
    const { cos, sin } = this
    return {
      zoom,
      at: (x: number) => {
        const across = (x - this.x) / zoom
        return {
          along: across * cos + away * sin,
          side: across * sin - away * cos,
        }
      },
    }
  }

  /** Middle of the visible water, `distance` from the ship. */
  ahead(distance: number) {
    return { along: this.sin * distance, side: -this.cos * distance }
  }

  /** Fades things out as they pass the viewer. */
  nearness = (zoom: number) => clamp((3 - zoom) / 1.2)
}
