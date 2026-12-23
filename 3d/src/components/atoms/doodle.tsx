/** Little ink drawings for the margins of the log. */
const DRAWINGS = {
  /** The whale of the harbor, with its stack. */
  whale: (
    <>
      <path d="M44 74h146q9 1 8 12-2 34-34 41-52 9-86-5-28-13-33-41M45 74q-8 1-13-4-15-2-18-19 13-3 22 6 0-18 13-26 10 12 3 30" />
      <path d="M70 72V52h22v20M94 72V52h22v20M118 72V52h22v20M142 72V52h22v20M82 50V31h22v19M106 50V31h22v19M130 50V31h22v19M106 29V11h22v18" />
      <path d="M77 57v10M85 57v10M101 57v10M109 57v10M125 57v10M133 57v10M149 57v10M157 57v10M89 36v9M97 36v9M113 36v9M121 36v9M137 36v9M145 36v9M113 16v8M121 16v8" />
      <path d="M4 118q14-9 27 0t24 2M182 122q12-8 22 0t26-2M20 134q12-7 24 0t26 0t26 1t26-1t26 0t26 0" />
    </>
  ),
  cloud: (
    <>
      <path d="M62 96q-28 0-28-23 1-20 23-21 6-28 36-28 27 0 35 24 34-4 36 24-1 24-28 24z" />
      <path d="M78 96v20M100 96v32M122 96v20M72 116h12v12H72zM94 128h12v10H94zM116 116h12v12h-12z" />
      <path d="M66 62q4-16 20-18M184 40l10-6M190 56h12M30 44l-10-6" />
    </>
  ),
  lighthouse: (
    <>
      <path d="M94 118l7-68h24l7 68M97 50h32M103 50V32h20v18M100 32l13-14 13 14zM99 72h28M97 94h33M96 84l30-9M94 107l34-10" />
      <path d="M96 38L36 24M96 46L34 54M130 38l58-16M130 46l62 8M108 118v-12h10v12" />
      <path d="M60 126q14-14 32-8h42q20-6 34 8M30 134q14-8 28 0t28 0t28 0t28 0t28 0t28 0" />
    </>
  ),
  anchor: (
    <>
      <path d="M112 40v88M88 56h48M112 40a11 11 0 1 1 1 0M64 94q6 34 48 36 42-2 48-36M64 94l-9 14M64 94l14 9M160 94l9 14M160 94l-14 9" />
      <path d="M120 24q30-14 44 6t-16 26-12 34 28 32" />
    </>
  ),
  pencil: (
    <>
      <path d="M60 112l12-28 66-62 18 18-66 62zM72 84l18 18M130 30l18 18M60 112l11-5-6-6z" />
      <path d="M52 126q16-8 28 0t30-2t34 2t30-3" />
    </>
  ),
  container: (
    <>
      <path d="M38 58l112-10v62L38 122zM150 48l36 16v58l-36-12M38 58l36-18 112 24M112 52v62" />
      <path d="M50 66v46M62 65v46M74 64v46M86 63v45M98 62v45M122 60v44M138 58v44M112 48V20M112 20l-26 28M112 20l34 30M112 20V8" />
    </>
  ),
}

export type Drawing = keyof typeof DRAWINGS

const BY_KIND = { milestone: "lighthouse", event: "anchor", note: "pencil", shipped: "container" } as const

/** The drawing an entry asks for with `doodle:`, or the usual one for its kind. */
export const drawingFor = (entry: { doodle: string; kind: keyof typeof BY_KIND }): Drawing =>
  entry.doodle in DRAWINGS ? (entry.doodle as Drawing) : BY_KIND[entry.kind]

export default function Doodle({ of, className = "" }: { of: Drawing; className?: string }) {
  return (
    <svg viewBox="0 0 230 146" aria-hidden="true" className={`log-doodle ${className}`}>
      <filter id="log-wobble" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="4" />
      </filter>
      <g filter="url(#log-wobble)">{DRAWINGS[of]}</g>
    </svg>
  )
}
