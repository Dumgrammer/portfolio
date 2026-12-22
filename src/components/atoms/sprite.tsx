/** Draws a sprite from rows of characters; "." is transparent. */
export default function Sprite({
  rows,
  palette,
  x = 0,
  y = 0,
}: {
  rows: string[]
  palette: Record<string, string>
  x?: number
  y?: number
}) {
  const rects: React.ReactNode[] = []
  rows.forEach((row, ry) => {
    let start = 0
    while (start < row.length) {
      const ch = row[start]
      let end = start + 1
      while (end < row.length && row[end] === ch) end++
      if (palette[ch]) {
        rects.push(
          <rect
            key={`${ry}-${start}`}
            x={x + start}
            y={y + ry}
            width={end - start}
            height={1}
            fill={palette[ch]}
          />,
        )
      }
      start = end
    }
  })
  return <>{rects}</>
}

