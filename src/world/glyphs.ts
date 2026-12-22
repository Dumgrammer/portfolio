import type { Ctx } from "@/world/pixels"

/** A 3x5 pixel alphabet, one digit of octal per row. */
const GLYPHS: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644",
  G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447",
  M: "57755", N: "65555", O: "25552", P: "65644", Q: "25563", R: "65655",
  S: "34216", T: "72222", U: "55557", V: "55552", W: "55775", X: "55255",
  Y: "55222", Z: "71247", "0": "75557", "1": "26227", "2": "61247",
  "3": "61216", "4": "55711", "5": "74616", "6": "34757", "7": "71222",
  "8": "75757", "9": "75716", "&": "25256",
}

export const textWidth = (text: string) => text.length * 4 - 1

/** Writes centred on x, with its top at y, in the current fill. */
export function write(ctx: Ctx, text: string, x: number, y: number) {
  let left = Math.round(x - textWidth(text) / 2)
  for (const letter of text) {
    const rows = GLYPHS[letter] ?? ""
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < 3; col++) {
        if (Number(rows[row]) & (4 >> col)) ctx.fillRect(left + col, y + row, 1, 1)
      }
    }
    left += 4
  }
}
