import CardGrid from "@/components/atoms/card-grid"
import StackCard from "@/components/molecules/stack-card"
import PortTemplate from "@/components/templates/port-template"
import { STACK } from "@/data"

export default function StackPage() {
  return (
    <PortTemplate>
      <CardGrid>
        {STACK.map((group) => (
          <StackCard key={group.group} group={group} />
        ))}
      </CardGrid>
    </PortTemplate>
  )
}
