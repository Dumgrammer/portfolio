/**
 * Rewrites addresses from earlier versions of the site before it reads them, so
 * shared links work. The harbor used to live at /3d, and the 2D ocean at
 * /classic, and the pier at /desk. Older names of sections are handled by `stageAt`.
 */
export function followMoved() {
  const base = import.meta.env.BASE_URL
  const { pathname, hash } = window.location
  const path = pathname.slice(base.length)
  if (/^classic(\/|$)/.test(path)) {
    window.location.replace(base + path.replace(/^classic\/?/, "2d/") + hash)
  } else if (/^desk(\/|$)/.test(path)) {
    window.location.replace(base + path.replace(/^desk\/?/, "pier/") + hash)
  } else if (/^3d(\/|$)/.test(path)) {
    window.history.replaceState(null, "", base + path.replace(/^3d\/?/, "") + hash)
  }
}
