import AboutScene from "@/components/organisms/about-scene"
import BuildScene from "@/components/organisms/build-scene"
import CertifiedScene from "@/components/organisms/certified-scene"
import CloudScene from "@/components/organisms/cloud-scene"
import HonorsScene from "@/components/organisms/honors-scene"
import ImagesScene from "@/components/organisms/images-scene"
import IntroScene from "@/components/organisms/intro-scene"
import NetworkScene from "@/components/organisms/network-scene"
import ProjectScene from "@/components/organisms/project-scene"
import { PROJECTS } from "@/data"

/** One continuous journey through the harbor. See src/story/stages.ts. */
export default function Harbor() {
  return (
    <>
      <IntroScene />
      <AboutScene />
      <BuildScene />
      <ImagesScene />
      {PROJECTS.map((project, i) => (
        <ProjectScene key={project.name} project={project} index={i} />
      ))}
      <CertifiedScene />
      <HonorsScene />
      <NetworkScene />
      <CloudScene />
    </>
  )
}
