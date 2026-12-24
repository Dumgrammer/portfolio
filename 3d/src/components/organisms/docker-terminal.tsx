import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useNavigate } from "react-router-dom"
import TerminalWindow from "~/components/atoms/terminal-window"
import {
  ABOUT,
  CERTS,
  CONTACT,
  EXPERIENCE,
  PROJECTS,
  STACK,
  WINS,
} from "@/data"
import { HARBOR, stageAt, STAGES, STOPS } from "~/story/stages"

type Entry = { id: number; command: string; output: string }

const PROMPT = "karl@harbor:~$"
const QUICK = [
  "docker ps",
  "docker images",
  "docker logs experience",
  "docker inspect karl",
  "sail images",
  "help",
]

const STOP_NAMES = STOPS.map((stop) => stop.id).join(" | ")

const HELP = `docker ps                 projects on board
docker images             tech stack
docker logs experience    work history
docker inspect karl       the short version
docker inspect certs      certifications
docker history wins       achievements
docker pull cv            download my CV
sail <stop>               ${STOP_NAMES}
clear                     wipe the screen`

const INTRO: Entry = {
  id: 0,
  command: "docker run karl/portfolio",
  output:
    "This terminal works. Try a command, or type help.",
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
    case "docker inspect karl":
      return JSON.stringify(
        {
          Name: "Karl Lacap",
          Role: ABOUT.role,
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
      const path = name === "harbor" ? HARBOR : `${HARBOR}/${name}`
      const stage = STAGES[stageAt(path)]
      if (path === HARBOR || stage.path !== HARBOR) {
        navigate(path)
        output = `Setting sail for ${name}`
      } else {
        output = `Stops: ${STOP_NAMES}`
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
    <TerminalWindow title="karl@harbor" className="font-mono text-sm">
      <div
        ref={screen}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}
        className="h-[min(13rem,34svh)] overflow-y-auto px-4 pt-4"
      >
        {entries.map((e) => (
          <div key={e.id} className="mb-3">
            <div className="break-words">
              <span className="text-[#74d08c]">{PROMPT}</span> {e.command}
            </div>
            <pre className="mt-1 whitespace-pre-wrap font-mono text-mist [overflow-wrap:anywhere]">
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
        <label htmlFor="terminal-input" className="shrink-0 text-[#74d08c]">
          <span className="sr-only">Terminal command, </span>
          {PROMPT}
        </label>
        <input
          id="terminal-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="help"
          className="min-w-0 flex-1 bg-transparent text-base caret-brass outline-none placeholder:text-mist sm:text-sm"
        />
      </form>

      <div className="flex flex-wrap gap-2 border-t-2 border-rim px-4 py-3">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => submit(q)}
            className="cursor-pointer bg-rim px-2.5 py-1.5 text-xs transition hover:bg-dock hover:text-hull"
          >
            {q}
          </button>
        ))}
      </div>
    </TerminalWindow>
  )
}
