import { PROJECTS, STACK } from "@/data"
import { CONTAINERS, PAINT as P } from "./paint"

/** A shipping container seen from the doors, as a shelf box. */
function Box({ x, y, w, h, color, label }: { x: number; y: number; w: number; h: number; color: string; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={color} rx="1.5" />
      {Array.from({ length: Math.floor(w / 7) }, (_, i) => (
        <rect key={i} x={x + 4 + i * 7} y={y + 4} width="2.2" height={h - 8} fill="#000" opacity="0.12" />
      ))}
      <rect x={x} y={y} width={w} height="3" fill="#fff" opacity="0.18" />
      <rect x={x + w / 2 - 0.6} y={y + 2} width="1.2" height={h - 4} fill="#000" opacity="0.25" />
      <rect x={x + 6} y={y + h / 2 - 7} width={w - 12} height="13" fill="#fbf6ee" opacity="0.88" />
      <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill={P.ink} letterSpacing="0.5">
        {label}
      </text>
    </g>
  )
}

/** Labels short enough for a shelf box. */
const LABELS: Record<string, string> = {
  languages: "LANG",
  frontend: "FRONT",
  backend: "BACKEND",
  cloud: "DEVOPS",
  testing: "QA",
  aws: "AWS",
}
const short = (group: string) => {
  const word = group.split(/[\s&]+/)[0].toLowerCase()
  return LABELS[word] ?? word.slice(0, 6).toUpperCase()
}

/** A plant whose leaves trail down; `side` flips it. */
function Trailing({ x, y, length, flip = false }: { x: number; y: number; length: number; flip?: boolean }) {
  const s = flip ? -1 : 1
  const leaves = Array.from({ length: Math.round(length / 22) }, (_, i) => {
    const t = i * 22
    const sway = Math.sin(i * 1.3) * 10
    return { cx: x + s * sway, cy: y + t, r: (i % 3) * 25 - 25 }
  })
  return (
    <g className="sway">
      <path d={`M${x} ${y} ${leaves.map((l) => `L${l.cx} ${l.cy}`).join(" ")}`} stroke={P.leafDark} strokeWidth="1.6" fill="none" />
      {leaves.map((l, i) => (
        <ellipse key={i} cx={l.cx + (i % 2 ? 7 : -7)} cy={l.cy} rx="9" ry="6.5" transform={`rotate(${l.r} ${l.cx} ${l.cy})`} fill={i % 3 ? P.leaf : P.leafLight} />
      ))}
    </g>
  )
}

/** Shelves of shipping containers: the stack, one layer each. */
export function Shelf() {
  const rows = [465, 580, 700]
  return (
    <g>
      <ellipse cx="435" cy="722" rx="125" ry="10" fill="#5a3e24" opacity="0.25" filter="url(#soft)" />
      <rect x="330" y="350" width="210" height="372" fill={P.woodDark} />
      <rect x="342" y="362" width="186" height="340" fill={P.woodDeep} />
      <rect x="342" y="362" width="186" height="340" fill="#000" opacity="0.12" />
      {rows.map((y) => (
        <g key={y}>
          <rect x="336" y={y} width="198" height="12" fill={P.woodLight} />
          <rect x="336" y={y + 10} width="198" height="3" fill="#000" opacity="0.18" />
        </g>
      ))}
      <rect x="326" y="344" width="218" height="14" fill={P.woodLight} />
      {STACK.map((group, i) => {
        const row = Math.floor(i / 2)
        const floor = row === 0 ? 465 : row === 1 ? 580 : 700
        const x = i % 2 ? 438 : 348
        return <Box key={group.group} x={x} y={floor - 52} w={84} h={52} color={CONTAINERS[i % CONTAINERS.length]} label={short(group.group)} />
      })}
      {/* a pot on top, trailing down the side */}
      <path d="M470 344 h40 l-5 -28 h-30 z" fill="#d7a382" />
      <rect x="472" y="312" width="36" height="6" fill="#c08f6f" />
      <g>
        {[
          [480, 300, -20], [494, 292, 15], [504, 304, 40], [470, 306, -50], [488, 286, -5], [462, 318, -70], [512, 312, 70],
        ].map(([cx, cy, r], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx="12" ry="8" transform={`rotate(${r} ${cx} ${cy})`} fill={i % 2 ? P.leaf : P.leafLight} />
        ))}
      </g>
      <Trailing x={472} y={320} length={150} flip />
      <Trailing x={346} y={352} length={210} />
    </g>
  )
}

/** The desk itself: top, legs, and a stack of drawers. */
export function Desk() {
  return (
    <g>
      <ellipse cx="895" cy="742" rx="300" ry="16" fill="#5a3e24" opacity="0.28" filter="url(#soft)" />
      {/* left leg panel */}
      <rect x="622" y="576" width="26" height="166" fill="url(#wood-side)" />
      {/* modesty panel at the back */}
      <rect x="648" y="578" width="320" height="70" fill={P.woodDark} opacity="0.9" />
      {/* drawers */}
      <rect x="966" y="576" width="206" height="168" fill="url(#wood)" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="976" y={588 + i * 52} width="186" height="44" fill={P.woodLight} stroke={P.woodDark} strokeWidth="1.5" />
          <rect x="1054" y={606 + i * 52} width="30" height="6" rx="3" fill={P.woodDark} />
        </g>
      ))}
      {/* top, with a soft edge */}
      <path d="M606 560 H1188 L1196 578 H598 Z" fill={P.woodLight} />
      <rect x="598" y="576" width="598" height="10" fill={P.wood} />
      <rect x="598" y="584" width="598" height="3" fill="#000" opacity="0.15" />
    </g>
  )
}

/** The monitor, showing `docker ps` of the projects. */
export function Monitor() {
  return (
    <g>
      <ellipse cx="890" cy="562" rx="70" ry="6" fill="#000" opacity="0.18" />
      <path d="M868 520 h44 l6 34 h-56 z" fill="url(#steel)" />
      <ellipse cx="890" cy="557" rx="46" ry="5" fill={P.steel} />
      <rect x="760" y="352" width="260" height="176" rx="10" fill="url(#steel)" />
      <rect x="772" y="362" width="236" height="148" rx="3" fill="url(#screen)" />
      <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#cfe3f4">
        <circle cx="781" cy="371" r="2.2" fill="#e0715c" />
        <circle cx="789" cy="371" r="2.2" fill="#e6b450" />
        <circle cx="797" cy="371" r="2.2" fill="#78b07e" />
        <text x="780" y="390">
          <tspan fill="#78b07e">karl@desk</tspan>
          <tspan fill="#8fb2cf">:~$ </tspan>docker ps
        </text>
        <text x="780" y="404" fill="#7f97ad">IMAGE               STATUS</text>
        {PROJECTS.slice(0, 5).map((p, i) => (
          <text key={p.name} x="780" y={418 + i * 13}>
            {`${p.name.toLowerCase().replace(/\s+/g, "-").slice(0, 18).padEnd(20, " ")}`}
            <tspan fill="#78b07e">Up</tspan>
          </text>
        ))}
        <text x="780" y="500">
          <tspan fill="#78b07e">karl@desk</tspan>
          <tspan fill="#8fb2cf">:~$ </tspan>
          <tspan className="caret" fill="#cfe3f4">▍</tspan>
        </text>
      </g>
      <rect x="772" y="362" width="236" height="148" rx="3" fill="#fff" opacity="0.04" />
      <circle cx="890" cy="519" r="2.5" fill={P.steelDark} />
    </g>
  )
}

/** A conference badge hanging off the monitor's corner. */
export function Badge({ photo }: { photo: string }) {
  return (
    <g>
      <path d="M1012 360 q14 40 4 78 M1016 360 q22 42 8 78" stroke={P.docker} strokeWidth="3" fill="none" />
      <g className="swing" style={{ transformOrigin: "1014px 360px" }}>
        <rect x="996" y="436" width="48" height="66" rx="4" fill={P.paper} stroke="#d8ccb9" />
        <rect x="996" y="436" width="48" height="13" rx="4" fill={P.docker} />
        <rect x="1012" y="440" width="16" height="4" rx="2" fill="#fff" opacity="0.8" />
        <clipPath id="badge-photo">
          <circle cx="1020" cy="466" r="11" />
        </clipPath>
        <image href={photo} x="1007" y="453" width="26" height="26" clipPath="url(#badge-photo)" preserveAspectRatio="xMidYMid slice" />
        <circle cx="1020" cy="466" r="11" fill="none" stroke={P.docker} strokeWidth="1.5" />
        <rect x="1004" y="483" width="32" height="3" fill={P.ink} opacity="0.7" />
        <rect x="1008" y="490" width="24" height="2.5" fill={P.ink} opacity="0.35" />
      </g>
    </g>
  )
}

export function Keyboard() {
  return (
    <g>
      <path d="M800 556 h170 l6 10 h-182 z" fill="#efe9e0" stroke="#d4cbbf" />
      {Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 14 }, (_, c) => (
          <rect key={`${r}-${c}`} x={806 + c * 11.5 + r * 1.5} y={558 + r * 2.6} width="9" height="1.6" fill="#d6cec3" />
        )),
      )}
      <ellipse cx="996" cy="563" rx="10" ry="5" fill="#efe9e0" stroke="#d4cbbf" />
    </g>
  )
}

/** A mug of coffee, still steaming. */
export function Mug() {
  return (
    <g>
      <g className="steam" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7">
        <path d="M1056 512 q-6 -10 0 -18 q6 -8 0 -16" />
        <path d="M1068 514 q-6 -10 0 -18 q6 -8 0 -16" />
      </g>
      <ellipse cx="1062" cy="562" rx="22" ry="4" fill="#000" opacity="0.15" />
      <path d="M1044 522 h36 v34 q0 6 -6 6 h-24 q-6 0 -6 -6 z" fill="#d97f5e" />
      <path d="M1080 530 q14 0 14 12 q0 12 -14 12" stroke="#d97f5e" strokeWidth="5" fill="none" />
      <ellipse cx="1062" cy="522" rx="18" ry="3.5" fill="#6b4a32" />
      <text x="1062" y="546" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#fbf6ee">
        {"</>"}
      </text>
    </g>
  )
}

/** A pleated desk lamp. */
export function Lamp() {
  return (
    <g>
      <ellipse cx="1140" cy="562" rx="30" ry="5" fill="#000" opacity="0.15" />
      <ellipse cx="1140" cy="556" rx="26" ry="6" fill="#c9a27a" />
      <rect x="1137" y="452" width="6" height="104" fill="#c9a27a" />
      <path d="M1104 452 h72 l-12 -52 h-48 z" fill="#f3e8d6" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${1118 + i * 6} 400 L${1106 + i * 8.5} 452`} stroke="#dccbb2" strokeWidth="1" />
      ))}
      <path className="night-only" d="M1104 452 h72 l-12 -52 h-48 z" fill="#ffe3a6" opacity="0.7" />
    </g>
  )
}

/** A soft toy of the Docker whale, carrying its containers. */
export function Whale() {
  return (
    <g className="whale">
      <ellipse cx="704" cy="560" rx="52" ry="5" fill="#000" opacity="0.16" />
      <path d="M654 540 q0 20 40 20 h22 q34 0 38 -28 q2 -10 -8 -10 h-84 q-8 0 -8 18 z" fill={P.whale} />
      <path d="M654 540 q-14 -4 -16 -22 q10 6 16 4 q-2 -10 6 -14 q4 12 2 28 z" fill={P.whale} />
      <path d="M662 548 q30 10 82 -8" stroke={P.whaleDark} strokeWidth="2" fill="none" opacity="0.5" />
      <circle cx="728" cy="534" r="2.8" fill={P.ink} />
      <circle cx="729" cy="533" r="0.9" fill="#fff" />
      <path d="M736 542 q-5 4 -10 1" stroke={P.ink} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="722" cy="542" rx="4" ry="2.4" fill="#f2a3a3" opacity="0.7" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={672 + i * 15} y="508" width="13" height="13" rx="1.5" fill={P.whale} stroke={P.whaleDark} strokeWidth="1" />
      ))}
      {[0, 1].map((i) => (
        <rect key={i} x={679 + i * 15} y="494" width="13" height="13" rx="1.5" fill={P.whale} stroke={P.whaleDark} strokeWidth="1" />
      ))}
      <rect x="686" y="480" width="13" height="13" rx="1.5" fill={P.whale} stroke={P.whaleDark} strokeWidth="1" />
    </g>
  )
}

/** An office chair, turned a little towards the room. */
export function Chair() {
  return (
    <g>
      <ellipse cx="880" cy="900" rx="130" ry="16" fill="#5a3e24" opacity="0.25" filter="url(#soft)" />
      {/* base and wheels */}
      <g stroke="#a59a8d" strokeWidth="9" strokeLinecap="round">
        <path d="M880 850 L790 884 M880 850 L970 884 M880 850 L846 906 M880 850 L920 906 M880 850 L880 872" />
      </g>
      {[
        [786, 890], [974, 890], [844, 912], [922, 912],
      ].map(([x, y]) => (
        <circle key={`${x}`} cx={x} cy={y} r="9" fill="#5e5650" />
      ))}
      <rect x="873" y="760" width="14" height="92" fill="#b3a99c" />
      {/* seat */}
      <path d="M770 742 q110 -22 220 0 q8 22 -4 34 q-106 18 -212 0 q-12 -12 -4 -34 z" fill="#b6a592" />
      <path d="M770 742 q110 -22 220 0 q-110 18 -220 0 z" fill="#c8b8a4" />
      {/* back */}
      <path d="M792 560 q88 -26 176 0 q10 90 -6 172 q-82 16 -164 0 q-16 -82 -6 -172 z" fill="#c3b29e" />
      <path d="M806 574 q74 -18 148 0 q6 70 -6 140 q-68 12 -136 0 q-12 -70 -6 -140 z" fill="#d1c1ad" />
      <path d="M806 574 q74 -18 148 0" stroke="#fff" strokeOpacity="0.4" strokeWidth="3" fill="none" />
      {/* arms */}
      <path d="M760 690 q-8 50 14 62" stroke="#a59a8d" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M1000 690 q8 50 -14 62" stroke="#a59a8d" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="742" y="682" width="40" height="11" rx="5" fill="#9f9488" />
      <rect x="978" y="682" width="40" height="11" rx="5" fill="#9f9488" />
    </g>
  )
}

/** A fluffy rug under the chair. */
export function Rug() {
  const tufts = Array.from({ length: 70 }, (_, i) => {
    const a = (i / 70) * Math.PI * 2
    return [880 + Math.cos(a) * 372, 880 + Math.sin(a) * 66] as const
  })
  return (
    <g>
      <ellipse cx="880" cy="880" rx="372" ry="66" fill="#efe3cf" />
      {tufts.map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} l${(i % 3) * 3 - 3} ${y > 880 ? 7 : -6}`} stroke="#efe3cf" strokeWidth="5" strokeLinecap="round" />
      ))}
      <ellipse cx="880" cy="880" rx="330" ry="52" fill="none" stroke="#e2d3bb" strokeWidth="3" strokeDasharray="2 7" />
      <ellipse cx="880" cy="880" rx="372" ry="66" fill="#fff" filter="url(#grain)" opacity="0.5" />
    </g>
  )
}

/** A small homelab rack: four servers, blinking away. */
export function Rack() {
  return (
    <g>
      <ellipse cx="1290" cy="738" rx="74" ry="9" fill="#3b2a1a" opacity="0.3" filter="url(#soft)" />
      <rect x="1226" y="532" width="128" height="204" rx="4" fill="#4a4643" />
      <rect x="1232" y="538" width="116" height="192" fill="#34312f" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="1238" y={546 + i * 44} width="104" height="36" rx="2" fill="#57524e" />
          {Array.from({ length: 8 }, (_, j) => (
            <rect key={j} x={1272 + j * 8} y={552 + i * 44} width="4" height="24" fill="#3f3b38" />
          ))}
          <circle className="led" style={{ animationDelay: `${i * 0.7}s` }} cx="1250" cy={558 + i * 44} r="3" fill="#7fd18b" />
          <circle className="led" style={{ animationDelay: `${i * 0.7 + 0.35}s` }} cx="1260" cy={558 + i * 44} r="3" fill={i === 2 ? "#e6b450" : "#7fd18b"} />
          <rect x="1246" y={568 + i * 44} width="18" height="3" fill="#8d857e" />
        </g>
      ))}
      {/* a whale sticker on the side */}
      <g transform="translate(1300 720)">
        <rect x="-16" y="-12" width="32" height="14" rx="3" fill={P.docker} />
        <path d="M-10 -3 q0 4 8 4 h6 q6 0 7 -6 h-21 z" fill="#fff" />
      </g>
      <path d="M1354 600 q40 20 38 120" stroke="#3a3633" strokeWidth="3" fill="none" />
    </g>
  )
}

/** A cardboard box painted like a container, with a cat asleep in it. */
export function CatBox() {
  return (
    <g>
      <ellipse cx="1470" cy="772" rx="84" ry="10" fill="#3b2a1a" opacity="0.3" filter="url(#soft)" />
      <rect x="1396" y="688" width="150" height="82" fill="#c9773f" />
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={1402 + i * 7.2} y="694" width="2.6" height="70" fill="#000" opacity="0.11" />
      ))}
      <rect x="1396" y="688" width="150" height="4" fill="#fff" opacity="0.2" />
      <text x="1471" y="738" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#fbe9d6" opacity="0.9">
        cat:latest
      </text>
      {/* the cat */}
      <g className="cat">
        <path d="M1410 690 q4 -38 56 -40 q50 0 62 40 z" fill={P.cat} />
        <path d="M1420 664 l-4 -18 l14 10 z M1450 652 l8 -16 l6 18 z" fill={P.cat} />
        <path d="M1421 662 l-2 -10 l8 6 z" fill="#d9a0a0" />
        <path d="M1430 676 q6 4 12 0 M1452 674 q6 4 12 0" stroke={P.ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M1444 682 l2 2 l2 -2" stroke={P.ink} strokeWidth="1.2" fill="none" />
        <path d="M1528 688 q30 -4 24 -30 q-4 -12 -14 -8" stroke={P.cat} strokeWidth="9" fill="none" strokeLinecap="round" className="tail" />
        <path d="M1478 660 q20 4 34 24" stroke={P.catDark} strokeWidth="3" fill="none" opacity="0.5" />
      </g>
      <g className="zzz" fontFamily="JetBrains Mono, monospace" fill={P.ink} opacity="0.55">
        <text x="1478" y="640" fontSize="12">z</text>
        <text x="1490" y="626" fontSize="15">z</text>
        <text x="1504" y="608" fontSize="18">Z</text>
      </g>
      <path d="M1396 688 l-14 -20 h40 z M1546 688 l14 -22 h-40 z" fill="#b8692f" />
    </g>
  )
}
