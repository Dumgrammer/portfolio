/**
 * Just enough Markdown for the log: headings, paragraphs, lists, quotes, code,
 * images, links, bold, and italics. Everything is escaped first, so a stray
 * `<` in an entry stays text.
 */

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function inline(s: string, src: (path: string) => string): string {
  const safe = (url: string) => (/^(https?:|mailto:|\/|#)/.test(url) || !/:/.test(url) ? url : "#")
  // code, pictures, and links are set aside first, so emphasis can't reach into them
  const kept: string[] = []
  const keep = (html: string) => `\u0000${kept.push(html) - 1}\u0000`
  return escape(s)
    .replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`))
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) =>
      keep(`<img src="${src(safe(url))}" alt="${alt}" loading="lazy">`),
    )
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const out = /^https?:/.test(url) ? ' target="_blank" rel="noreferrer"' : ""
      const href = url.startsWith("/") ? src(url) : safe(url)
      return keep(`<a href="${href}"${out}>${label}</a>`)
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*]+)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/(^|[^_\w])_([^_]+)_(?!\w)/g, "$1<em>$2</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, n) => kept[Number(n)])
}

/** `src` turns a picture's path, or a link within the site, into its address. */
export function markdown(text: string, src: (path: string) => string = (p) => p): string {
  const out: string[] = []
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    if (line.startsWith("```")) {
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i])
      i++
      out.push(`<pre><code>${escape(code.join("\n"))}</code></pre>`)
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      // the entry's title is the page's only h1
      const level = Math.min(4, heading[1].length + 1)
      out.push(`<h${level}>${inline(heading[2], src)}</h${level}>`)
      i++
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      out.push("<hr>")
      i++
      continue
    }
    if (line.startsWith(">")) {
      const quote: string[] = []
      for (; i < lines.length && lines[i].startsWith(">"); i++) quote.push(lines[i].replace(/^>\s?/, ""))
      out.push(`<blockquote>${markdown(quote.join("\n"), src)}</blockquote>`)
      continue
    }
    const bullet = /^\s*([-*]|\d+\.)\s+/
    if (bullet.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items: string[] = []
      for (; i < lines.length && bullet.test(lines[i]); i++) items.push(lines[i].replace(bullet, ""))
      const tag = ordered ? "ol" : "ul"
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it, src)}</li>`).join("")}</${tag}>`)
      continue
    }
    const para: string[] = []
    for (; i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|```|\s*([-*]|\d+\.)\s)/.test(lines[i]); i++) {
      para.push(lines[i])
    }
    out.push(`<p>${inline(para.join(" "), src)}</p>`)
  }
  return out.join("\n")
}
