import Icon from "@/components/atoms/icon"
import { useNavLayout } from "@/nav-layout"

/** Moves the navigation between the top and the side of the screen. */
export default function LayoutToggle() {
  const { layout, toggleLayout } = useNavLayout()
  const label =
    layout === "top" ? "Move navigation to the side" : "Move navigation to the top"
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={toggleLayout}
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-[#2496ed]/40 text-[#9fc4e6] transition hover:bg-[#2496ed]/20 hover:text-white"
    >
      <Icon name={layout === "top" ? "sideLayout" : "topLayout"} />
    </button>
  )
}
