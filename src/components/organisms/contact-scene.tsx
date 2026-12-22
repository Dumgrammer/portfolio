import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import Colophon from "@/components/molecules/colophon"
import ContactPanel from "@/components/organisms/contact-panel"
import PortScene from "@/components/organisms/port-scene"
import { beat } from "@/story/route"

/** Where the voyage ends: a port that is open. */
export default function ContactScene() {
  return (
    <PortScene path="/contact">
      <Slot>
        <Float beat={beat("contact")}>
          <ContactPanel />
          <div className="mt-5 short:hidden">
            <Colophon />
          </div>
        </Float>
      </Slot>
    </PortScene>
  )
}
