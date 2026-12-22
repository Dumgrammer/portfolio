import Brackets from "@/components/atoms/brackets"
import ContactPanel from "@/components/organisms/contact-panel"
import PortTemplate from "@/components/templates/port-template"

export default function ContactPage() {
  return (
    <PortTemplate>
      <ContactPanel />
      <p className="mt-10 text-center font-mono text-xs text-[#c9d8e4]">
        <Brackets>
          <span>designed &amp; built by Karl Lacap — 2026</span>
        </Brackets>
      </p>
    </PortTemplate>
  )
}
