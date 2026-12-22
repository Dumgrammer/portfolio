import Icon, { type IconName } from "@/components/atoms/icon"

export type ToggleOption<T extends string> = {
  id: T
  label: string
  icon: IconName
}

export default function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: ToggleOption<T>[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div
      className="flex h-9 w-full items-center gap-0.5 border border-sidebar-border bg-paper p-0.5"
      role="group"
      aria-label={label}
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          title={opt.label}
          aria-label={opt.label}
          aria-pressed={value === opt.id}
          onClick={() => onChange(opt.id)}
          className={`flex h-8 flex-1 items-center justify-center transition ${
            value === opt.id ? "bg-ink text-paper" : "text-faint hover:text-ink"
          }`}
        >
          <Icon name={opt.icon} />
        </button>
      ))}
    </div>
  )
}
