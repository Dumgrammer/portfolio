import type { FormEvent } from "react"
import { CONTACT } from "@/data"

const FIELD =
  "mt-1 block w-full border-2 border-[#45608a] bg-[#081226] px-3 py-2 text-base text-foam sm:text-sm"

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
      <label className="block font-mono text-xs text-mist">
        Name
        <input name="name" required autoComplete="name" className={FIELD} />
      </label>
      <label className="block font-mono text-xs text-mist">
        Message
        <textarea name="message" required rows={3} className={`${FIELD} resize-none`} />
      </label>
      <button type="submit" className="key-blue">
        Write the email
      </button>
    </form>
  )
}
