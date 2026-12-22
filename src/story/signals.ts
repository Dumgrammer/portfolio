/** Lets content and the scene behind it point things out to each other. */

/** Images to look at up close, opened at one of them. */
export type Album = { pictures: { image: string; title: string; note: string }[]; index: number }

type Signals = {
  "story:crate": number
  "story:badge": number
  "story:tech": string | null
  "story:album": Album
}

function send<K extends keyof Signals>(name: K, detail: Signals[K]) {
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

/** Returns a function that stops listening. */
export function onSignal<K extends keyof Signals>(
  name: K,
  handler: (detail: Signals[K]) => void,
): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<Signals[K]>).detail)
  window.addEventListener(name, listener)
  return () => window.removeEventListener(name, listener)
}

/** Lights up a container by its position in CARGO; -1 clears it. */
export const pointAtCrate = (index: number) => send("story:crate", index)

/** Brings a certification badge forward; -1 clears it. */
export const pointAtBadge = (index: number) => send("story:badge", index)

/** Traces the cables that carry a technology; null shows them all. */
export const traceTech = (tech: string | null) => send("story:tech", tech)

export const openAlbum = (album: Album) => send("story:album", album)
