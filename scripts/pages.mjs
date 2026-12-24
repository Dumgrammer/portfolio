/**
 * GitHub Pages serves about.html at /about and 404.html for anything else, so
 * every address needs a file. The last step of `npm run build`.
 */
import { copyFileSync, mkdirSync, readdirSync } from "node:fs"
import { dirname } from "node:path"

/** Sections of the pier, which is the main site. */
const PIER = ["about", "projects", "experience", "stack", "certifications", "achievements", "notebook", "contact"]
/** Sections of the 3D harbor at /3d, and older names of them. */
const HARBOR = ["about", "build", "images", "certified", "honors", "network", "cloud"]
const RENAMED = ["experience", "projects", "stack", "certifications", "achievements", "contact"]
const PROJECTS = [
  "curiodocs",
  "provident-loan-system",
  "lasc-rfid",
  "smile",
  "sentinelstream",
]
const images = PROJECTS.map((project) => `images/${project}`)

/** Entries of the captain's log, one page each; see src/log/entries.ts. */
const LOG = readdirSync("content/log")
  .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
  .map((file) => `log/${file.slice(0, -3)}`)

const copy = (from) => (page) => {
  mkdirSync(dirname(`dist/${page}`), { recursive: true })
  copyFileSync(from, `dist/${page}.html`)
}
const pier = copy("dist/index.html")
const harbor = copy("dist/3d/index.html")

for (const page of ["404", ...PIER]) pier(page)
for (const page of ["3d", "log", ...LOG]) harbor(page)
for (const page of [...HARBOR, ...RENAMED, ...images]) harbor(`3d/${page}`)
// addresses from before, which src/moved.ts forwards
for (const page of [...HARBOR.filter((page) => !PIER.includes(page)), ...images]) pier(page)
for (const old of ["pier", "desk", "2d", "classic"]) {
  for (const page of ["index", "log", ...PIER]) pier(`${old}/${page}`)
}
