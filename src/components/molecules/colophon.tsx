import { asset } from "@/asset"

/** Closing line, with the way over to the 3D site. */
export default function Colophon() {
  return (
    <p className="text-center font-mono text-xs text-[#c9d8e4]">
      Designed &amp; built by Karl Lacap, 2026 ·{" "}
      <a href={asset("3d/")} className="underline underline-offset-4 hover:text-white">
        3D version
      </a>
    </p>
  )
}
