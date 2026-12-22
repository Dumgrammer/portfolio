import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { useNavigate } from "react-router-dom"
import { CERTS, CONTACT, EXPERIENCE, PROJECTS, STACK, WINS } from "@/data"
import { SHARED_TECH } from "@/network"
import { PORTS } from "@/ports"

type Entry = { id: number; command: string; output: string }

const PROMPT = "karl@harbor:~$"
const QUICK = [
  "docker ps",
  "docker images",
  "docker logs experience",
  "docker inspect karl",
  "sail projects",
  "help",
]

const PORT_NAMES = PORTS.map((p) => p.label.toLowerCase()).join(" | ")

const HELP = `docker ps                 projects on board
docker images             tech stack
docker logs experience    work history
docker inspect karl       the short version
docker network ls         technology projects share
docker inspect certs      certifications
docker history wins       achievements
docker pull cv            download my CV
sail <port>               ${PORT_NAMES}
clear                     wipe the screen`

const INTRO: Entry = {
  id: 0,
  command: "docker run karl/portfolio",
  output:
    "Karl Lacap: aspiring DevOps & Cloud engineer.\nThis terminal works. Try a command, or type help.",
}

function run(command: string): string {
  switch (command) {
    case "help":
    case "docker":
    case "docker help":
      return HELP
    case "docker ps":
      return PROJECTS.map((p) => `${p.name}\n  ${p.tag}\n  ${p.href}`).join("\n")
    case "docker images":
      return STACK.map((g) => `${g.group}\n  ${g.items.join(", ")}`).join("\n")
    case "docker logs experience":
      return EXPERIENCE.map((j) => `[${j.when}] ${j.role} @ ${j.org}`).join("\n")
    case "docker network ls":
      return SHARED_TECH.map(
        ({ tech, projects }) =>
          `${tech}\n  ${projects.map((i) => PROJECTS[i].name).join(", ")}`,
      ).join("\n")
    case "docker inspect karl":
      return JSON.stringify(
        {
          Name: "Karl Lacap",
          Role: "Aspiring DevOps & Cloud engineer",
          Education: "BS Information Technology, Cum Laude",
          Certified: CERTS[0].name,
          OpenToWork: true,
        },
        null,
        2,
      )
    case "docker inspect certs":
      return CERTS.map((c) => `${c.name}\n  ${c.issuer}`).join("\n")
    case "docker history wins":
      return WINS.map((w) => `${w.stat}\n  ${w.label}`).join("\n")
    default:
      return `${command}: command not found. Type help to see what works.`
  }
}

export default function DockerTerminal() {
  const [entries, setEntries] = useState<Entry[]>([INTRO])
  const [value, setValue] = useState("")
  const [history, setHistory] = useState<string[]>([])
  const [cursor, setCursor] = useState(0)
  const nextId = useRef(1)
  const inputId = useId()
  const screen = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const el = screen.current
    if (el) el.scrollTop = el.scrollHeight
  }, [entries])

  function submit(raw: string) {
    const typed = raw.trim().replace(/\s+/g, " ")
    const command = typed.toLowerCase()
    setValue("")
    if (!command) return

    const nextHistory = [...history, typed]
    setHistory(nextHistory)
    setCursor(nextHistory.length)

    if (command === "clear") {
      setEntries([])
      return
    }

    let output: string
    if (command === "docker pull cv") {
      const link = document.createElement("a")
      link.href = CONTACT.cv
      link.download = CONTACT.cvFile
      link.click()
      output = `Downloading ${CONTACT.cvFile}`
    } else if (/^(sail|open)\b/.test(command)) {
      const name = command.split(" ")[1]
      const port = PORTS.find((p) => p.label.toLowerCase() === name)
      if (port) {
        navigate(port.path)
        output = `Setting sail for ${port.label}`
      } else {
        output = `Ports: ${PORT_NAMES}`
      }
    } else {
      output = run(command)
    }

    const entry = { id: nextId.current++, command: typed, output }
    setEntries((prev) => [...prev, entry])
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    e.preventDefault()
    const next = Math.min(
      history.length,
      Math.max(0, cursor + (e.key === "ArrowUp" ? -1 : 1)),
    )
    setCursor(next)
    setValue(history[next] ?? "")
  }

  return (
    <div className="px-box bg-[#0b1424] font-mono text-sm text-[#d7e6f7]">
      <div className="flex items-center gap-2 bg-[#1b2c4a] px-4 py-2 text-xs">
        <span className="h-2.5 w-2.5 bg-g-red" />
        <span className="h-2.5 w-2.5 bg-g-yellow" />
        <span className="h-2.5 w-2.5 bg-g-green" />
        <span className="ml-2">terminal</span>
      </div>

      <div
        ref={screen}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}
        className="h-52 max-sm:h-32 short:h-24 overflow-y-auto px-4 pt-4"
      >
        {entries.map((e) => (
          <div key={e.id} className="mb-3">
            <div className="break-words">
              <span className="text-[#74d08c]">{PROMPT}</span> {e.command}
            </div>
            <pre className="mt-1 whitespace-pre-wrap font-mono text-[#a9bfd9] [overflow-wrap:anywhere]">
              {e.output}
            </pre>
          </div>
        ))}
      </div>

      <form
        className="flex items-center gap-2 px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit(value)
        }}
      >
        <label htmlFor={inputId} className="shrink-0 text-[#74d08c]">
          <span className="sr-only">Terminal command, </span>
          {PROMPT}
        </label>
        <input
          id={inputId}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="help"
          className="min-w-0 flex-1 bg-transparent text-base caret-g-yellow outline-none placeholder:text-[#7f95b3] sm:text-sm"
        />
      </form>

      <div className="flex flex-wrap gap-2 border-t-2 short:hidden border-[#1b2c4a] px-4 py-3">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => submit(q)}
            className="cursor-pointer bg-[#1b2c4a] px-2.5 py-1.5 text-xs transition hover:bg-[#2a4370]"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}
