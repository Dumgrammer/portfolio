/** Lets story panels point at things in the 3D scene without knowing about it. */

type Signals = {
  "story:hover": number
  "story:tech": string | null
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

/** Lights up a container by its position in CARGO; -1 clears it. */
export const hoverContainer = (index: number) => send("story:hover", index)

/** Traces the network links that carry a technology; null shows them all. */
export const highlightTech = (tech: string | null) => send("story:tech", tech)
