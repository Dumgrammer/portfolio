import { useEffect, useState, type ReactNode } from "react"
import HarborConsole from "@/components/organisms/harbor-console"
import HarborNav from "@/components/organisms/harbor-nav"
import HarborPager from "@/components/organisms/harbor-pager"
import HarborWorld from "@/components/organisms/harbor-world"
import PictureViewer from "@/components/organisms/picture-viewer"
import { STAGES, STOPS } from "@/story/stages"

/** The harbor, its navigation, and the console. Sections scroll in front. */
export default function SiteShell({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState(0)
  const { stop, status, command } = STAGES[stage]

  useEffect(() => {
    document.title = STOPS.find((s) => s.id === stop)!.title
  }, [stop])

  return (
    <div className="relative min-h-full overflow-x-clip font-body text-ink">
      <HarborWorld onStage={setStage} />
      <HarborNav stop={stop} />
      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-5">
        {children}
      </main>
      <HarborConsole status={status} command={command} />
      <HarborPager />
      <PictureViewer />
    </div>
  )
}
