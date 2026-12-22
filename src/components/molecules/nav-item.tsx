import { Link } from "react-router-dom"

export default function NavItem({
  to,
  label,
  active,
  onNavigate,
}: {
  to: string
  label: string
  active: boolean
  onNavigate?: () => void
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className={`group flex items-center gap-2 px-2.5 py-1.5 text-[0.9375rem] transition ${
        active
          ? "font-medium text-t-blue"
          : "text-muted hover:bg-nav-hover hover:text-ink"
      }`}
    >
      <span
        className={`font-mono text-xs transition ${
          active ? "opacity-100" : "opacity-0 group-hover:opacity-40"
        }`}
      >
        →
      </span>
      {label}
    </Link>
  )
}
