import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { asset } from "@/asset"
import { isAtDesk, leaveDesk, sitAtDesk } from "@/desk"
import { useTheme } from "@/theme"
import Talk from "../molecules/talk"
import PierMenu from "../organisms/pier-menu"
import PierWorld from "../organisms/pier-world"
import SpotPanel from "../organisms/spot-panel"
import { addressOf, spotAt, spotOf } from "../../spots"
import type { PlaceId } from "../../world/layout"

const HELLO = ["Hi, I'm Karl! I write software, and I'm working my way into DevOps and the cloud.", "This is my room. My projects are on the shelf, and the rest of my work is out on the ship."]
const KEYS = "Walk with the arrow keys or WASD, or click where you want to go. Press E when you're next to something."
const TAPS = "Tap where you want to go, or tap a name to open it."

/** The world fills the screen; what Karl walks up to opens as a page over it. */
export default function PierShell() {
  const { spot } = useParams()
  const found = spotAt(spot)
  const open = found?.id ?? null
  const navigate = useNavigate()
  const { resolved, setMode } = useTheme()
  const night = resolved === "dark"
  const [back] = useState(() => !open && isAtDesk())
  const [talking, setTalking] = useState(!open && !back)
  const [failed, setFailed] = useState(false)
  const [touch] = useState(() => window.matchMedia("(hover: none)").matches)

  useEffect(leaveDesk, [])
  useEffect(() => {
    document.title = found ? `${found.name} — Karl's pier` : "Karl Lacap — The pier"
    if (found) setTalking(false)
  }, [found])

  const onClose = useCallback(() => navigate("/"), [navigate])
  const onLamp = useCallback((from?: { x: number; y: number }) => setMode(night ? "light" : "dark", from), [night, setMode])
  const onReach = useCallback(
    (id: PlaceId) => {
      if (id === "lamp" || id === "lantern") onLamp()
      else if (id === "computer") {
        sitAtDesk()
        window.location.assign(asset("3d"))
      } else {
        const section = spotOf(id)
        if (section) navigate(addressOf(section.id))
      }
    },
    [navigate, onLamp],
  )
  const onWalk = useCallback(() => setTalking(false), [])
  const onFail = useCallback(() => {
    setFailed(true)
    setTalking(false)
  }, [])

  return (
    <div className="font-body">
      <h1 className="sr-only">Karl Lacap</h1>
      {/* out of reach while a page lies over it */}
      <div inert={!!open}>
        <PierWorld night={night} talking={talking} open={open} back={back} onReach={onReach} onWalk={onWalk} onFail={onFail} />
        <PierMenu night={night} fixed={failed} onLamp={onLamp} />
      </div>
      {talking ? <Talk who="Karl" lines={[...HELLO, touch ? TAPS : KEYS]} onDone={onWalk} /> : null}
      {open ? <SpotPanel spot={open} onClose={onClose} /> : null}
    </div>
  )
}
