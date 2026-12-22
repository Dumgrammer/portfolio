import type { FormEvent } from "react"
import { CONTACT } from "@/data"

const FIELD =
  "mt-1 w-full border border-[#2496ed]/40 bg-[#071222]/70 px-3 py-2 text-base text-[#eaf4fd] placeholder:text-[#7f9bb8] sm:text-sm"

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
      <label className="block font-mono text-xs text-[#9fc4e6]">
        Name
        <input name="name" required autoComplete="name" className={FIELD} />
      </label>
      <label className="block font-mono text-xs text-[#9fc4e6]">
        Message
        <textarea name="message" required rows={3} className={`${FIELD} resize-none`} />
      </label>
      <button
        type="submit"
        className="cursor-pointer bg-[#2496ed] px-4 py-2 font-mono text-sm font-bold text-[#04101f] transition hover:bg-[#58b1f5]"
      >
        Write the email
      </button>
    </form>
  )
}
