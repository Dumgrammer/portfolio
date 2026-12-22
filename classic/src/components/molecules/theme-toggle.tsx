import SegmentedToggle, {
  type ToggleOption,
} from "~/components/molecules/segmented-toggle"
import { useTheme, type ThemeMode } from "@/theme"

const OPTIONS: ToggleOption<ThemeMode>[] = [
  { id: "system", label: "System", icon: "system" },
  { id: "light", label: "Light", icon: "light" },
  { id: "dark", label: "Dark", icon: "dark" },
]

export default function ThemeToggle() {
  const { mode, setMode } = useTheme()
  return (
    <SegmentedToggle
      label="Color theme"
      options={OPTIONS}
      value={mode}
      onChange={setMode}
    />
  )
}
