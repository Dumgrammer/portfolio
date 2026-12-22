import { useEffect, useRef } from "react"

export type Picture = { image: string; title: string; note: string }

/** Shows certificates and photos full size, one after another. */
export default function PictureViewer({
  pictures,
  index,
  onChange,
}: {
  pictures: Picture[]
  /** Picture on show; null when closed. */
  index: number | null
  onChange: (index: number | null) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picture = index === null ? null : pictures[index]
  const isOpen = picture !== null

  useEffect(() => {
    if (isOpen) dialog.current?.showModal()
    else dialog.current?.close()
  }, [isOpen])

  const move = (by: number) => {
    if (index !== null) onChange((index + by + pictures.length) % pictures.length)
  }

  return (
    <dialog
      ref={dialog}
      aria-label={picture?.title}
      onClose={() => onChange(null)}
      onClick={(e) => e.target === e.currentTarget && onChange(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1)
        if (e.key === "ArrowLeft") move(-1)
      }}
      className="viewer"
    >
      {picture ? (
        <div className="px-box bg-surface text-ink">
          <img
            src={picture.image}
            alt={picture.title}
            className="mx-auto h-[62svh] w-full bg-paper object-contain p-3"
          />
          <div className="border-t-2 border-line p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-2xl leading-none">{picture.title}</h2>
                <p className="mt-1.5 text-sm text-muted">{picture.note}</p>
              </div>
              <span role="status" className="shrink-0 font-mono text-xs text-faint">
                {index! + 1} of {pictures.length}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Previous picture"
                className="px-key bg-paper"
              >
                ←
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => move(1)}
                className="px-key bg-[#1d63a3] text-white"
              >
                Next →
              </button>
              <a
                href={picture.image}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto font-mono text-xs underline underline-offset-4 max-sm:hidden"
              >
                Full size
              </a>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="px-key bg-paper max-sm:ml-auto"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
