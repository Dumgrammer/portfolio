/** Sections only the harbor has; the names it shares with the pier open the pier's. */
const HARBOR = /^(build|images|certified|honors|network|cloud)(\/|$)/

/** Where an address from an earlier version of the site is now, or null if it hasn't moved. */
export function movedTo(path: string, hash = ""): string | null {
  // the harbor was at the root
  if (HARBOR.test(path)) return `3d/${path}${hash}`
  if (/^projects\/?$/.test(path) && hash) return `3d/images/${hash.slice(1)}`
  // the pier was at /pier, and before that at /desk; the 2D ocean at /2d and /classic had the same sections
  const [, old, rest] = /^(pier|desk|2d|classic)(?:\/(.*))?$/.exec(path) ?? []
  if (!old) return null
  return (/^log\/?$/.test(rest ?? "") ? "notebook" : (rest ?? "")) + hash
}

/** Goes on to the new address, so shared links work; true if the page is about to be left. */
export function followMoved() {
  const base = import.meta.env.BASE_URL
  const { pathname, hash } = window.location
  const to = movedTo(pathname.slice(base.length), hash)
  if (to === null) return false
  if (to.startsWith("3d/")) {
    window.location.replace(base + to)
    return true
  }
  window.history.replaceState(null, "", base + to)
  return false
}
