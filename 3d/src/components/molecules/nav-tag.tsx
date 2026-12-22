import { Link } from "react-router-dom"
import PixelIcon, { type PixelIconName } from "~/components/atoms/pixel-icon"

/** Shipping tag that hangs from the crane beam by two ropes. */
export default function NavTag({
  to,
  label,
  icon,
  active,
}: {
  to: string
  label: string
  icon: PixelIconName
  active: boolean
}) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className="nav-tag group"
    >
      <PixelIcon name={icon} className="h-[18px] w-[18px] shrink-0 sm:h-[22px] sm:w-[22px]" />
      <span>{label}</span>
    </Link>
  )
}
