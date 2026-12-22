import { useEffect, useRef, useState } from "react"
import Manifest from "@/components/atoms/manifest"
import { onSignal, type Picture } from "@/story/signals"

/** Holds a certificate or photo up to the light without leaving the harbor. */
export default function PictureViewer() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [picture, setPicture] = useState<Picture | null>(null)

  useEffect(
    () =>
      onSignal("story:picture", (next) => {
        setPicture(next)
        dialog.current?.showModal()
      }),
    [],
  )

  return (
    <dialog
      ref={dialog}
      aria-label={picture?.title}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="viewer"
    >
      {picture ? (
        <Manifest title={picture.title}>
          <img
            src={picture.image}
            alt={picture.title}
            className="mx-auto max-h-[64svh] w-auto max-w-full object-contain p-3"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
            <p className="text-sm">{picture.note}</p>
            <div className="flex gap-3">
              <a
                href={picture.image}
                target="_blank"
                rel="noopener noreferrer"
                className="key-paper"
              >
                Full size
              </a>
              <button
                type="button"
                autoFocus
                onClick={() => dialog.current?.close()}
                className="key-blue"
              >
                Close
              </button>
            </div>
          </div>
        </Manifest>
      ) : null}
    </dialog>
  )
}
