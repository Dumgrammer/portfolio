import { asset } from "@/asset"
import { sitAtDesk } from "@/desk"

/** Out of the computer again, back to the desk it stands on at the pier. */
export default function DeskLink() {
  return (
    <a href={asset("")} onClick={sitAtDesk} className="desk-link key-dark">
      <span aria-hidden="true">← </span>Back to the desk
    </a>
  )
}
