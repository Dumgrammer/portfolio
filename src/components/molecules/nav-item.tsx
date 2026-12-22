import { Link } from "react-router-dom"

/** Navigation link. Rows fill a list; bars sit side by side. */
export default function NavItem({
  to,
  label,
  active,
  variant = "row",
  onNavigate,
}: {
  to: string
  label: string
  active: boolean
  variant?: "row" | "bar"
  onNavigate?: () => void
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2.5 font-mono transition ${
        variant === "bar" ? "h-9 px-2.5 text-[0.8rem]" : "px-3 py-2 text-sm"
      } ${
        active
          ? "bg-[#2496ed]/25 text-white shadow-[inset_0_-2px_0_#2496ed]"
          : "text-[#c3d6e8] hover:bg-[#2496ed]/15 hover:text-white"
      }`}
    >
      {variant === "row" ? (
        <span
          aria-hidden="true"
          className={`h-2 w-2 border border-[#2496ed] ${active ? "bg-[#2496ed]" : ""}`}
        />
      ) : null}
      {label}
    </Link>
  )
}
