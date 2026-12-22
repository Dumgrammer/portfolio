import WhaleMark from "@/components/atoms/whale-mark"

export default function SiteMark() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl leading-none text-white">
      <WhaleMark className="h-[22px] w-8" />
      <span>karl.lacap</span>
    </span>
  )
}
