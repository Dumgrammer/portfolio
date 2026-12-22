/**
 * GitHub Pages serves about.html at /about and 404.html for anything else, so
 * every address needs a file. The last step of `npm run build`.
 */
import { copyFileSync, mkdirSync } from "node:fs"

const PAGES = [
  "about",
  "experience",
  "projects",
  "stack",
  "certifications",
  "achievements",
  "contact",
]
const HARBOR = ["about", "build", "images", "certified", "honors", "network", "cloud"]
const PROJECTS = [
  "curiodocs",
  "provident-loan-system",
  "lasc-rfid",
  "smile",
  "sentinelstream",
]

const site = (page) => copyFileSync("dist/index.html", `dist/${page}.html`)
const harbor = (page) => copyFileSync("dist/3d/index.html", `dist/3d/${page}.html`)

mkdirSync("dist/classic", { recursive: true })
mkdirSync("dist/images", { recursive: true })
mkdirSync("dist/3d/images", { recursive: true })

for (const page of ["404", ...PAGES]) site(page)
// addresses from before, which src/moved.ts forwards
for (const page of ["index", ...PAGES]) site(`classic/${page}`)
for (const page of HARBOR.slice(1)) site(page)
for (const project of PROJECTS) site(`images/${project}`)
for (const page of HARBOR) harbor(page)
for (const project of PROJECTS) harbor(`images/${project}`)
