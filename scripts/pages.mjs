/**
 * GitHub Pages serves about.html at /about and 404.html for anything else, so
 * every address needs a file. The last step of `npm run build`.
 */
import { copyFileSync } from "node:fs"

copyFileSync("dist/index.html", "dist/404.html")

for (const page of [
  "about",
  "experience",
  "projects",
  "stack",
  "certifications",
  "achievements",
  "contact",
]) {
  copyFileSync("dist/classic/index.html", `dist/classic/${page}.html`)
}
