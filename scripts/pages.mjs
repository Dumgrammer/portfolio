/**
 * GitHub Pages serves about.html at /about and 404.html for anything else, so
 * every address needs a file. The last step of `npm run build`.
 */
import { copyFileSync, mkdirSync, readdirSync } from "node:fs"

/** Sections of the harbor, which is the main site. */
const HARBOR = ["about", "build", "images", "certified", "honors", "network", "cloud"]
const PROJECTS = [
  "curiodocs",
  "provident-loan-system",
  "lasc-rfid",
  "smile",
  "sentinelstream",
]
/** Ports of the 2D ocean. The main site answers to these names as well. */
const PORTS = [
  "about",
  "experience",
  "projects",
  "stack",
  "certifications",
  "achievements",
  "contact",
]

/** Entries of the captain's log, one page each; see src/log/entries.ts. */
const LOG = readdirSync("content/log")
  .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
  .map((file) => `log/${file.slice(0, -3)}`)

const harbor = (page) => copyFileSync("dist/index.html", `dist/${page}.html`)
/** Containers at /pier, which open a section each. */
const PIER = ["about", "projects", "experience", "stack", "certifications", "achievements", "log", "contact"]

const ocean = (page) => copyFileSync("dist/2d/index.html", `dist/2d/${page}.html`)
const images = PROJECTS.map((project) => `images/${project}`)

for (const folder of ["images", "3d/images", "classic", "log", "desk"]) {
  mkdirSync(`dist/${folder}`, { recursive: true })
}

for (const page of new Set(["404", ...HARBOR, ...PORTS, ...images, "log", ...LOG])) harbor(page)
for (const page of PORTS) ocean(page)
for (const page of PIER) copyFileSync("dist/pier/index.html", `dist/pier/${page}.html`)
// addresses from before, which 3d/src/moved.ts forwards
for (const page of ["index", ...HARBOR, ...images]) harbor(`3d/${page}`)
for (const page of ["index", ...PORTS]) harbor(`classic/${page}`)
for (const page of ["index", ...PIER]) harbor(`desk/${page}`)
