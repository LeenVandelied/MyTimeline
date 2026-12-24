'use client'

import { RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * #599 — Ouverture, fermeture et place de la bulle des événements de la frise large.
 *
 * Écouteurs délégués, posés une fois sur la racine de la frise : l'état vit dans `EventTooltip`,
 * un survol ne re-rend donc jamais `TimelineView`. Échap passe par l'écouteur clavier de la
 * frise, qui appelle `dismiss`.
 */

/** Le temps de passer de l'événement à la bulle, ou de son nom à sa barre. */
const GRACE_MS = 300
/** Calme (ms) après un défilement avant qu'un survol puisse rouvrir la bulle. */
const SCROLL_QUIET_MS = 200
/**
 * Silence (ms) au-delà duquel un défilement ne vient plus du focus clavier. Le navigateur fait
 * défiler en douceur : chaque `scroll` prolonge ce délai, un geste de la personne y met fin.
 */
const FOCUS_SCROLL_MS = 500
/** Touches qui déplacent le focus : le défilement qu'elles causent ne ferme pas la bulle. */
const FOCUS_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'Tab',
  'Shift',
])
/** Écart (px) entre l'événement et la bulle, puis entre la bulle et les bords visibles. */
const GAP_PX = 8
const EDGE_PX = 8

const PILL_SELECTOR = '[data-testid="timeline-event"]'
const LABEL_SELECTOR = '[data-testid="timeline-event-outside-label"]'

/** Élément survolé ou focalisé (barre, repère ou nom extérieur) et pastille de son événement. */
interface TooltipTarget {
  pill: Element
  anchor: Element
}

function targetAt(node: EventTarget | null): TooltipTarget | null {
  if (!(node instanceof Element)) return null
  const pill = node.closest(PILL_SELECTOR)
  if (pill) return { pill, anchor: pill }
  // Le nom extérieur suit sa barre dans le DOM (`EventPill`).
  const label = node.closest(LABEL_SELECTOR)
  const bar = label?.previousElementSibling
  return label && bar ? { pill: bar, anchor: label } : null
}

/**
 * Au-dessus de l'événement, dessous si la place manque, centrée sur sa partie visible.
 * `position:fixed` : la racine et la zone de défilement masquent leur débordement.
 */
function placeBubble(
  bubble: HTMLElement,
  anchor: Element,
  scroller: Element,
  gutterPx: number,
): void {
  if (!anchor.isConnected) return
  const event = anchor.getBoundingClientRect()
  const frame = scroller.getBoundingClientRect()
  const { width, height } = bubble.getBoundingClientRect()
  const { clientWidth, clientHeight } = document.documentElement
  const minLeft = Math.max(frame.left, 0) + EDGE_PX
  const maxRight = Math.min(frame.right, clientWidth) - EDGE_PX

  const from = Math.max(event.left, frame.left + gutterPx)
  const to = Math.min(event.right, maxRight)
  const left = Math.max(minLeft, Math.min((from + to - width) / 2, maxRight - width))

  const above = event.top - GAP_PX - height
  const below = Math.min(event.bottom + GAP_PX, clientHeight - EDGE_PX - height)
  const top = above >= EDGE_PX ? above : Math.max(EDGE_PX, below)

  bubble.style.left = `${left}px`
  bubble.style.top = `${top}px`
}

export interface EventTooltipState {
  /** `data-event-id` de l'événement montré, `null` quand la bulle est fermée. */
  eventId: string | null
  bubbleRef: RefObject<HTMLDivElement | null>
  /** Ferme la bulle ; `false` si elle l'était déjà. */
  dismiss: () => boolean
  /** Oublie un événement qui n'est plus affiché. */
  forget: () => void
}

export function useEventTooltip(
  rootRef: RefObject<HTMLElement | null>,
  scrollRef: RefObject<HTMLElement | null>,
  /** Largeur de la colonne des titres, qui recouvre le début de la piste. */
  gutterPx: number,
): EventTooltipState {
  const [shown, setShown] = useState<TooltipTarget | null>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const dismissRef = useRef<() => void>(() => {})

  // Sans dépendances : un rendu de la frise (zoom, empilage) peut avoir déplacé l'événement.
  useLayoutEffect(() => {
    if (!shown || !bubbleRef.current || !scrollRef.current) return
    placeBubble(bubbleRef.current, shown.anchor, scrollRef.current, gutterPx)
  })

  useEffect(() => {
    const root = rootRef.current
    const scroller = scrollRef.current
    if (!root || !scroller) return
    let current: TooltipTarget | null = null
    /** Pastille de l'événement sous le pointeur. */
    let hovered: Element | null = null
    let overBubble = false
    /** Événement fermé sous le pointeur (Échap, appui) : muet jusqu'à ce que le pointeur en sorte. */
    let muted: Element | null = null
    let graceTimer: ReturnType<typeof setTimeout> | null = null
    let lastScrollAt = -Infinity
    let focusScrollUntil = -Infinity

    const inBubble = (node: EventTarget | null) =>
      node instanceof Node && (bubbleRef.current?.contains(node) ?? false)

    const cancelGrace = () => {
      if (graceTimer !== null) clearTimeout(graceTimer)
      graceTimer = null
    }
    const close = () => {
      cancelGrace()
      overBubble = false
      if (!current) return
      current = null
      setShown(null)
    }
    const startGrace = () => {
      cancelGrace()
      if (!current) return
      graceTimer = setTimeout(() => {
        graceTimer = null
        // L'événement qui a le focus clavier garde sa bulle quand la souris s'en va.
        if (!current?.pill.matches(':focus-visible')) close()
      }, GRACE_MS)
    }
    const open = (target: TooltipTarget) => {
      cancelGrace()
      if (current?.pill === target.pill) return
      current = target
      setShown(target)
    }
    const setHovered = (pill: Element | null) => {
      if (pill === hovered) return
      hovered = pill
      muted = null
      if (pill !== null && pill === current?.pill) cancelGrace()
      else startGrace()
    }
    const closeAndMute = () => {
      close()
      muted = hovered
    }
    dismissRef.current = closeAndMute

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      if (inBubble(event.target)) {
        setHovered(null)
        overBubble = true
        cancelGrace()
        return
      }
      if (overBubble) {
        overBubble = false
        startGrace()
      }
      setHovered(targetAt(event.target)?.pill ?? null)
    }
    const onPointerOut = (event: PointerEvent) => {
      // Un passage à l'intérieur de la frise est traité par le `pointerover` qui suit.
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
      overBubble = false
      setHovered(null)
      startGrace()
    }
    // Ouverture sur un vrai mouvement : quand la page bouge sous une souris immobile (défilement,
    // détail refermé), le navigateur n'émet que `pointerover`.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.buttons !== 0) return
      if (scroller.hasAttribute('data-panning')) return
      const target = targetAt(event.target)
      if (!target || target.pill === current?.pill || target.pill === muted) return
      if (performance.now() - lastScrollAt < SCROLL_QUIET_MS) return
      focusScrollUntil = -Infinity
      open(target)
    }
    const onPointerDown = (event: PointerEvent) => {
      focusScrollUntil = -Infinity
      if (!inBubble(event.target)) closeAndMute()
    }
    // Entrée ou Espace sur l'événement : un clic sans appui.
    const onClick = (event: MouseEvent) => {
      if (!inBubble(event.target)) closeAndMute()
    }

    const onFocusIn = (event: FocusEvent) => {
      const target = targetAt(event.target)
      if (!target?.pill.matches(':focus-visible')) return
      focusScrollUntil = performance.now() + FOCUS_SCROLL_MS
      open(target)
    }
    const onFocusOut = (event: FocusEvent) => {
      if (!current || event.target !== current.pill) return
      if (hovered !== current.pill && !overBubble) close()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (!FOCUS_KEYS.has(event.key)) focusScrollUntil = -Infinity
    }
    const onWheel = (event: WheelEvent) => {
      focusScrollUntil = -Infinity
      if (!inBubble(event.target)) return
      // Zoom de la frise raté de peu : il ne doit pas zoomer la page.
      if (event.ctrlKey || event.metaKey) event.preventDefault()
      close()
    }
    const onScroll = (event: Event) => {
      // La frise, la page ou un conteneur parent : tout ce qui déplace les événements.
      if (!(event.target instanceof Node) || !event.target.contains(scroller)) return
      const now = performance.now()
      lastScrollAt = now
      if (now >= focusScrollUntil) {
        close()
        return
      }
      focusScrollUntil = now + FOCUS_SCROLL_MS
      if (current && bubbleRef.current) {
        placeBubble(bubbleRef.current, current.anchor, scroller, gutterPx)
      }
    }

    root.addEventListener('pointerover', onPointerOver)
    root.addEventListener('pointerout', onPointerOut)
    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('pointerdown', onPointerDown)
    root.addEventListener('click', onClick)
    root.addEventListener('focusin', onFocusIn)
    root.addEventListener('focusout', onFocusOut)
    root.addEventListener('keydown', onKeyDown)
    root.addEventListener('wheel', onWheel, { passive: false })
    // `scroll` ne remonte pas : seule la capture voit celui des conteneurs parents.
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', close)
    return () => {
      cancelGrace()
      dismissRef.current = () => {}
      root.removeEventListener('pointerover', onPointerOver)
      root.removeEventListener('pointerout', onPointerOut)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('click', onClick)
      root.removeEventListener('focusin', onFocusIn)
      root.removeEventListener('focusout', onFocusOut)
      root.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [rootRef, scrollRef, gutterPx])

  const dismiss = useCallback(() => {
    if (!bubbleRef.current) return false
    dismissRef.current()
    return true
  }, [])
  const forget = useCallback(() => setShown(null), [])

  return {
    eventId: shown?.pill.getAttribute('data-event-id') ?? null,
    bubbleRef,
    dismiss,
    forget,
  }
}
