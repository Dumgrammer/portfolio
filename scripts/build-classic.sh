#!/usr/bin/env bash
# Builds the first ocean version of the portfolio, exactly as it was at the
# commit below, into dist/classic. The last step of `npm run build`.
set -euo pipefail
cd "$(dirname "$0")/.."

commit=c7490fc649a064e6ee6bcd718794386feef715e3
site=$(echo "${BASE_PATH:-}" | sed 's#^/*##; s#/*$##')
out="$PWD/dist/classic"

# The deployment checks out only the latest commit, so fetch this one if needed.
if ! git cat-file -e "$commit^{commit}" 2>/dev/null &&
  ! git fetch --quiet --depth 1 origin "$commit"; then
  echo "Commit $commit is not available, so /classic can't be built." >&2
  # fine on a copy without git history, but never deploy without it
  [ -z "${CI:-}" ] && exit 0 || exit 1
fi

source=$(mktemp -d)
trap 'rm -rf "$source"' EXIT

git archive "$commit" | tar -x -C "$source"
ln -s "$PWD/node_modules" "$source/node_modules"
(
  cd "$source"
  BASE_PATH="${site:+$site/}classic" node_modules/.bin/vite build --outDir "$out" --emptyOutDir
)

# The only addition: a way back to the current site.
node - "$out/index.html" "/${site:+$site/}" <<'JS'
const fs = require("node:fs")
const [file, home] = process.argv.slice(2)
const style =
  "position:fixed;right:12px;bottom:12px;z-index:60;padding:8px 12px;" +
  "background:#0a1322;color:#e6edf4;border:1px solid #33486a;" +
  "font:13px 'JetBrains Mono',monospace;text-decoration:none"
const html = fs.readFileSync(file, "utf8")
const link = `<a href="${home}" style="${style}">Current version →</a>`
if (!html.includes("</body>")) throw new Error("No </body> to add the link to")
fs.writeFileSync(file, html.replace("</body>", `  ${link}\n  </body>`))
JS

# GitHub Pages serves about.html at /about, so refreshing a page works.
for page in about experience projects stack certifications achievements contact; do
  cp "$out/index.html" "$out/$page.html"
done
rm -f "$out/404.html"
