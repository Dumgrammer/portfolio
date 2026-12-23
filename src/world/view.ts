/** A point on screen. */
export type Spot = { x: number; y: number }

/**
 * The ocean seen from straight above, like a map. Everything outside the ship
 * goes through here, so the coast, the buoys, and the waves all move together
 * when the ship sails or turns. Positions are relative to the ship: `along`
 * runs towards its bow, and `side` away from the coast.
 *
 * Side-on in port the bow points right and the coast lies along the top of the
 * screen; under way the map has turned so the bow points up, and the coast
 * lies to the left.
 */
export class WaterView {
  /** Screen direction of one step along the route, and of one step out to sea. */
  cos = 1
  sin = 0
  /** Screen pixels per unit of distance. */
  scale = 0.5
  /** Where the ship is. */
  x = 0
  y = 0

  aim(yaw: number, x: number, y: number, scale: number) {
    // whole quarter turns stay pixel-exact
    const snap = (v: number) => (Math.abs(v) < 0.004 ? 0 : Math.abs(Math.abs(v) - 1) < 0.004 ? Math.sign(v) : v)
    this.cos = snap(Math.cos(yaw))
    this.sin = snap(Math.sin(yaw))
    this.x = x
    this.y = y
    this.scale = scale
  }

  spot(along: number, side: number): Spot {
    const { cos, sin, scale } = this
    return {
      x: this.x + (along * cos + side * sin) * scale,
      y: this.y + (side * cos - along * sin) * scale,
    }
  }

  /** What lies under a pixel; the reverse of `spot`. */
  under(x: number, y: number) {
    const { cos, sin, scale } = this
    const dx = (x - this.x) / scale
    const dy = (y - this.y) / scale
    return { along: dx * cos - dy * sin, side: dx * sin + dy * cos }
  }

  /** Sets a canvas up to draw a sprite whose rows run along the route, at a spot. */
  place(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.setTransform(this.cos, -this.sin, this.sin, this.cos, Math.round(x), Math.round(y))
  }
}
