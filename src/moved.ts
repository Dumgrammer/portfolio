/** Addresses from when the 3D harbor was the main site. */
const MOVED: Record<string, string> = {
  build: "stack",
  images: "projects",
  certified: "certifications",
  honors: "achievements",
  network: "experience",
  cloud: "contact",
}

/** Rewrites an old address before the site reads it, so shared links work. */
export function followMoved() {
  const base = import.meta.env.BASE_URL
  const { pathname, hash } = window.location
  const path = pathname.slice(base.length).replace(/^classic(\/|$)/, "")
  const [page, item] = path.split("/")
  const to = MOVED[page]
    ? `${MOVED[page]}${page === "images" && item ? `#${item}` : hash}`
    : `${path}${hash}`
  if (base + to !== pathname + hash) {
    window.history.replaceState(null, "", base + to)
  }
}
