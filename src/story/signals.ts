/** Lets story panels point at things in the 3D scene without knowing about it. */

/** An image to look at up close: a certificate or a photo. */
export type Picture = { image: string; title: string; note: string }

type Signals = {
  "story:jump": number
  "story:hover": number
  "story:badge": number
  "story:tech": string | null
  "story:picture": Picture
}

function send<K extends keyof Signals>(name: K, detail: Signals[K]) {
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

export function onSignal<K extends keyof Signals>(
  name: K,
  handler: (detail: Signals[K]) => void,
): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<Signals[K]>).detail)
  window.addEventListener(name, listener)
  return () => window.removeEventListener(name, listener)
}

/** The page is about to jump to a position, measured in stages. */
export const announceJump = (to: number) => send("story:jump", to)

/** Lights up a container by its position in CARGO; -1 clears it. */
export const hoverContainer = (index: number) => send("story:hover", index)

/** Brings a certification badge forward; -1 clears it. */
export const hoverBadge = (index: number) => send("story:badge", index)

/** Traces the network links that carry a technology; null shows them all. */
export const highlightTech = (tech: string | null) => send("story:tech", tech)

/** Opens an image over the harbor. */
export const showPicture = (picture: Picture) => send("story:picture", picture)
