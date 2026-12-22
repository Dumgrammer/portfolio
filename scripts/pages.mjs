/**
 * GitHub Pages serves about.html at /about and 404.html for anything else, so
 * every address needs a file. The last step of `npm run build`.
 */
import { copyFileSync, mkdirSync } from "node:fs"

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

const harbor = (page) => copyFileSync("dist/index.html", `dist/${page}.html`)
const ocean = (page) => copyFileSync("dist/2d/index.html", `dist/2d/${page}.html`)
const images = PROJECTS.map((project) => `images/${project}`)

for (const folder of ["images", "3d/images", "classic"]) {
  mkdirSync(`dist/${folder}`, { recursive: true })
}

for (const page of new Set(["404", ...HARBOR, ...PORTS, ...images])) harbor(page)
for (const page of PORTS) ocean(page)
// addresses from before, which 3d/src/moved.ts forwards
for (const page of ["index", ...HARBOR, ...images]) harbor(`3d/${page}`)
for (const page of ["index", ...PORTS]) harbor(`classic/${page}`)
