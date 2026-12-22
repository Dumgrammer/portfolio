import type { FormEvent } from "react"
import { CONTACT } from "@/data"

const FIELD =
  "mt-1.5 block w-full border border-[#3b516a] bg-[#0b1424] px-3 py-2 text-base text-[#f1f3f4] sm:text-sm"

/** The site has no server, so the message is handed to the visitor's mail app. */
export default function ContactForm() {
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const subject = `Portfolio message from ${data.get("name")}`
    const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(String(data.get("message")))}`
    window.location.href = `mailto:${CONTACT.email}?${query}`
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block font-mono text-xs text-[#a9bfd9]">
        Name
        <input name="name" required autoComplete="name" className={FIELD} />
      </label>
      <label className="block font-mono text-xs text-[#a9bfd9]">
        Message
        <textarea name="message" required rows={3} className={`${FIELD} resize-none`} />
      </label>
      <button
        type="submit"
        className="px-btn cursor-pointer bg-g-yellow text-[#14222f] [--frame:#f1f3f4]"
      >
        Write the email
      </button>
    </form>
  )
}
