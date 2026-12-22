import BuildScene from "@/components/organisms/build-scene"
import ExposeScene from "@/components/organisms/expose-scene"
import ImagesScene from "@/components/organisms/images-scene"
import IntroScene from "@/components/organisms/intro-scene"
import NetworkScene from "@/components/organisms/network-scene"
import ProjectScene from "@/components/organisms/project-scene"
import { PROJECTS } from "@/data"

/** One continuous shot through a running Docker host. See src/story. */
export default function Home() {
  return (
    <div className="story">
      <IntroScene />
      <BuildScene />
      <ImagesScene />
      {PROJECTS.map((project, i) => (
        <ProjectScene key={project.name} project={project} index={i} />
      ))}
      <NetworkScene />
      <ExposeScene />
    </div>
  )
}
