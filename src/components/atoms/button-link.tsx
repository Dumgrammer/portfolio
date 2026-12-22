import type { ReactNode } from "react"
import { Link } from "react-router-dom"

const VARIANTS = {
  primary: "bg-ink text-paper",
  secondary: "bg-surface hover:bg-paper",
  /** For use on the dark contact panel */
  highlight: "bg-g-yellow text-[#14222f] [--frame:#f1f3f4]",
  inverse: "bg-[#14222f] text-[#f1f3f4] [--frame:#f1f3f4] hover:bg-[#2a4257]",
}

type Props = {
  variant: keyof typeof VARIANTS
  children: ReactNode
} & (
  | { to: string }
  | { href: string; download?: string; external?: boolean }
)

/** Link styled as a button: `to` for in-app routes, `href` for the rest. */
export default function ButtonLink({ variant, children, ...target }: Props) {
  const className = `px-btn ${VARIANTS[variant]}`

  if ("to" in target) {
    return (
      <Link to={target.to} className={className}>
        {children}
      </Link>
    )
  }

  return (
    <a
      href={target.href}
      download={target.download}
      className={className}
      {...(target.external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    >
      {children}
    </a>
  )
}
