"use client"

import { useCallback, useState } from "react"

/**
 * Ein offenes <dialog> sperrt alles außerhalb und liegt über der ganzen Seite. Popups darin müssen deshalb
 * im Dialog selbst landen statt am Ende von <body>. `markerRef` gehört an ein Element neben dem Portal.
 */
export function useDialogContainer() {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)
  const markerRef = useCallback((marker: HTMLElement | null) => {
    if (marker) setDialog(marker.closest("dialog"))
  }, [])

  return { markerRef, container: dialog ?? undefined }
}
