import { useEffect, useState } from "react"
import AboutScene from "@/components/organisms/about-scene"
import AchievementsScene from "@/components/organisms/achievements-scene"
import CertificatesScene from "@/components/organisms/certificates-scene"
import ContactScene from "@/components/organisms/contact-scene"
import ExperienceScene from "@/components/organisms/experience-scene"
import HeroScene from "@/components/organisms/hero-scene"
import PictureViewer from "@/components/organisms/picture-viewer"
import ProjectsScene from "@/components/organisms/projects-scene"
import StackScene from "@/components/organisms/stack-scene"
import SiteShell from "@/components/templates/site-shell"
import { onSignal, type Album } from "@/story/signals"

/** Every port of call, in sailing order. */
export default function Voyage() {
  const [album, setAlbum] = useState<Album | null>(null)
  useEffect(() => onSignal("story:album", setAlbum), [])

  return (
    <>
      <SiteShell>
        <HeroScene />
        <AboutScene />
        <ExperienceScene />
        <ProjectsScene />
        <StackScene />
        <CertificatesScene />
        <AchievementsScene />
        <ContactScene />
      </SiteShell>
      <PictureViewer
        pictures={album?.pictures ?? []}
        index={album?.index ?? null}
        onChange={(index) =>
          setAlbum((now) => (now && index !== null ? { ...now, index } : null))
        }
      />
    </>
  )
}
