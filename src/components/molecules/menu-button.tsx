import Icon from "@/components/atoms/icon"

export default function MenuButton({
  open,
  onToggle,
  className = "",
}: {
  open: boolean
  onToggle: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={open ? "Close menu" : "Open menu"}
      onClick={onToggle}
      className={`flex h-9 w-9 items-center justify-center ${className}`}
    >
      <Icon name={open ? "close" : "menu"} />
    </button>
  )
}
