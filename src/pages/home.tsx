import Brackets from "@/components/atoms/brackets"
import CardGrid from "@/components/atoms/card-grid"
import ExperienceCard from "@/components/molecules/experience-card"
import ProjectCard from "@/components/molecules/project-card"
import Section from "@/components/molecules/section"
import StackCard from "@/components/molecules/stack-card"
import WinCard from "@/components/molecules/win-card"
import CertList from "@/components/organisms/cert-list"
import ContactPanel from "@/components/organisms/contact-panel"
import DockerTerminal from "@/components/organisms/docker-terminal"
import Hero from "@/components/organisms/hero"
import SiteShell from "@/components/templates/site-shell"
import { CERTS, EXPERIENCE, PROJECTS, STACK, WINS } from "@/data"

export default function Home() {
  return (
    <SiteShell>
      <section id="about" className="scroll-mt-28 space-y-10">
        <Hero />
        <DockerTerminal />
      </section>

      <Section
        id="experience"
        title="Experience"
        command="docker logs experience"
        accent="blue"
      >
        <div className="flex flex-col gap-8">
          {EXPERIENCE.map((job) => (
            <ExperienceCard key={job.role + job.org} job={job} />
          ))}
        </div>
      </Section>

      <Section
        id="projects"
        title="Selected projects"
        command="docker ps"
        accent="red"
        more={{ to: "/projects", label: "ALL PROJECTS" }}
      >
        <CardGrid>
          {PROJECTS.slice(0, 4).map((project) => (
            <ProjectCard key={project.name} project={project} />
          ))}
        </CardGrid>
      </Section>

      <Section
        id="stack"
        title="Tech stack"
        command="docker images"
        accent="green"
      >
        <CardGrid>
          {STACK.map((group) => (
            <StackCard key={group.group} group={group} />
          ))}
        </CardGrid>
      </Section>

      <Section
        id="certs"
        title="Certifications"
        command="docker inspect certs"
        accent="yellow"
        more={{ to: "/certifications", label: "ALL CERTIFICATIONS" }}
      >
        <CertList items={CERTS.slice(0, 3)} />
      </Section>

      <Section
        id="wins"
        title="Achievements"
        command="docker history wins"
        accent="red"
        more={{ to: "/achievements", label: "ALL ACHIEVEMENTS" }}
      >
        <CardGrid>
          {WINS.slice(0, 2).map((win) => (
            <WinCard key={win.label + win.stat} win={win} />
          ))}
        </CardGrid>
      </Section>

      <section id="contact" className="mt-24 scroll-mt-28">
        <ContactPanel />
        <p className="mt-8 text-center font-mono text-xs text-faint">
          <Brackets>
            <span>designed &amp; built by Karl Lacap — 2026</span>
          </Brackets>
        </p>
      </section>
    </SiteShell>
  )
}
