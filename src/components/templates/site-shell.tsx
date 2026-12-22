import type { ReactNode } from "react"
import PlayfulBackground from "@/components/organisms/playful-background"
import SideNav from "@/components/organisms/side-nav"
import TopNav from "@/components/organisms/top-nav"
import { useNavLayout } from "@/nav-layout"

export default function SiteShell({ children }: { children: ReactNode }) {
  const { layout } = useNavLayout()
  const isSide = layout === "side"

  return (
    <div className="relative min-h-full font-body text-ink">
      <PlayfulBackground />
      {isSide ? <SideNav /> : <TopNav />}
      <main
        className={
          isSide
            ? "relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-20 lg:ml-56 lg:mr-0 lg:w-[calc(100%-14rem)] lg:max-w-none lg:px-8 lg:pt-10"
            : "relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-28 sm:pt-32"
        }
      >
        <div className={isSide ? "mx-auto w-full max-w-5xl" : undefined}>
          {children}
        </div>
      </main>
    </div>
  )
}
