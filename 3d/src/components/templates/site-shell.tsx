import { useEffect, useState, type ReactNode } from "react"
import DeskLink from "~/components/atoms/desk-link"
import HarborConsole from "~/components/organisms/harbor-console"
import HarborPager from "~/components/organisms/harbor-pager"
import HarborRail from "~/components/organisms/harbor-rail"
import HarborWorld from "~/components/organisms/harbor-world"
import SkyOrb from "@/components/molecules/sky-orb"
import PictureViewer from "~/components/organisms/picture-viewer"
import { STAGES, STOPS } from "~/story/stages"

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
      <SkyOrb />
      <HarborRail stage={stage} />
      <main className="pointer-events-none relative z-10 mx-auto max-w-6xl px-4 sm:pl-5 sm:pr-12">
        {children}
      </main>
      <HarborConsole status={status} command={command} />
      <HarborPager />
      <DeskLink />
      <PictureViewer />
    </div>
  )
}
