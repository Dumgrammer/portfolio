import SegmentedToggle, {
  type ToggleOption,
} from "@/components/molecules/segmented-toggle"
import { useNavLayout, type NavLayout } from "@/nav-layout"

const OPTIONS: ToggleOption<NavLayout>[] = [
  { id: "side", label: "Side navigation", icon: "sideLayout" },
  { id: "top", label: "Top navigation", icon: "topLayout" },
]

export default function LayoutToggle() {
  const { layout, setLayout } = useNavLayout()
  return (
    <SegmentedToggle
      label="Navigation layout"
      options={OPTIONS}
      value={layout}
      onChange={setLayout}
    />
  )
}
