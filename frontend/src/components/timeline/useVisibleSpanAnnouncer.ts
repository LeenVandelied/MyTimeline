import { useCallback, useEffect, useRef } from 'react'
import { isSameSpan, type DateSpan } from './zoom'

/**
 * #824 — Annonce la période visible au parent seulement quand un jour change (un défilement
 * fluide ne change pas de jour à chaque image). La mémoire repart à zéro quand `onChange`
 * change : le parent qui renouvelle son callback (changement de filtre) reçoit la période à nouveau.
 */
export function useVisibleSpanAnnouncer(onChange?: (span: DateSpan) => void) {
  const last = useRef<DateSpan | null>(null)
  useEffect(() => {
    last.current = null
  }, [onChange])
  return useCallback(
    (span: DateSpan) => {
      if (!onChange) return
      if (last.current && isSameSpan(last.current, span)) return
      last.current = span
      onChange(span)
    },
    [onChange],
  )
}
