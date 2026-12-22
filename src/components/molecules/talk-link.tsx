import { Link } from "react-router-dom"

/** The one call to action in the navigation. */
export default function TalkLink({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void
  className?: string
}) {
  return (
    <Link
      to="/contact"
      onClick={onNavigate}
      className={`h-9 items-center justify-center bg-[#2496ed] px-4 font-mono text-[0.8rem] font-bold text-[#04101f] transition hover:bg-[#7cc4ff] ${className}`}
    >
      Let&apos;s talk
    </Link>
  )
}
