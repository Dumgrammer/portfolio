import { useEffect, useState } from "react"
import { prefersReducedMotion } from "@/voyage"

/** Corner terminal that types out the command for the current stage. */
export default function CliIndicator({
  command,
  className = "",
}: {
  command: string
  className?: string
}) {
  const [typed, setTyped] = useState(command)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setTyped(command)
      return
    }
    let length = 0
    setTyped("")
    const timer = setInterval(() => {
      length++
      setTyped(command.slice(0, length))
      if (length >= command.length) clearInterval(timer)
    }, 22)
    return () => clearInterval(timer)
  }, [command])

  return (
    <div
      aria-hidden="true"
      className={`glass px-3 py-2 font-mono text-xs text-[#e4f0fb] ${className}`}
    >
      <span className="text-[#58b1f5]">$</span> {typed}
      <span className="cli-caret">▌</span>
    </div>
  )
}
