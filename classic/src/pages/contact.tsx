import ContactPanel from "~/components/organisms/contact-panel"
import PortTemplate from "~/components/templates/port-template"

export default function ContactPage() {
  return (
    <PortTemplate>
      <div data-stop="Send a message">
        <ContactPanel />
      </div>
    </PortTemplate>
  )
}
