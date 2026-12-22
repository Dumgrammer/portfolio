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
      className="flex h-9 w-full items-center border border-[#2496ed]/40"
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
          className={`flex h-full flex-1 cursor-pointer items-center justify-center transition ${
            value === opt.id ? "bg-[#2496ed] text-[#04101f]"
              : "text-[#9fc4e6] hover:bg-[#2496ed]/20 hover:text-white"
          }`}
        >
          <Icon name={opt.icon} />
        </button>
      ))}
    </div>
  )
}
