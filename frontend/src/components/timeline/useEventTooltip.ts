'use client'

import { RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { placeBubble } from './event-tooltip-placement'

/**
 * #599 — Ouverture, fermeture et place de la bulle des événements de la frise large.
 *
 * Écouteurs délégués, posés une fois sur la racine de la frise : l'état vit dans `EventTooltip`,
 * un survol ne re-rend donc jamais `TimelineView`. Échap passe par l'écouteur clavier de la
 * frise, qui appelle `dismiss` ; `trackKeyboardFocus` ne fait que noter la dernière touche.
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
/** Touches qui déplacent le focus d'un événement à l'autre. */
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
 * Focus posé par la navigation au clavier, et défilement qu'il cause.
 *
 * `:focus-visible` ne suffit pas : il vaut aussi pour le focus RENDU à l'événement quand Échap ou
 * Entrée ferme le détail ou le formulaire d'édition. La dernière touche départage les deux, sans
 * délai. Écoutée sur la fenêtre, car le formulaire est monté hors de la frise, et en capture, car
 * le piège de focus arrête la propagation d'Échap.
 */
function trackKeyboardFocus() {
  let navigating = true
  let scrollUntil = -Infinity
  const endScroll = () => {
    scrollUntil = -Infinity
  }
  const onKeyDown = (event: KeyboardEvent) => {
    navigating = FOCUS_KEYS.has(event.key)
    if (!navigating) endScroll()
  }
  window.addEventListener('keydown', onKeyDown, { capture: true })
  return {
    /** Le focus reçu vient-il d'une touche de navigation ? */
    isNavigation: (target: Element) => navigating && target.matches(':focus-visible'),
    startScroll: () => {
      scrollUntil = performance.now() + FOCUS_SCROLL_MS
    },
    /** Un geste de la personne : le défilement qui suit est le sien. */
    endScroll,
    /** Ce défilement vient-il du focus ? Si oui, il prolonge le délai. */
    ownsScroll: (now: number) => {
      if (now >= scrollUntil) return false
      scrollUntil = now + FOCUS_SCROLL_MS
      return true
    },
    dispose: () => window.removeEventListener('keydown', onKeyDown, { capture: true }),
  }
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
    /** Pastille dont le focus, posé par la navigation, tient la bulle ouverte. */
    let held: Element | null = null
    let graceTimer: ReturnType<typeof setTimeout> | null = null
    let lastScrollAt = -Infinity
    const keyboardFocus = trackKeyboardFocus()

    const inBubble = (node: EventTarget | null) =>
      node instanceof Node && (bubbleRef.current?.contains(node) ?? false)

    const cancelGrace = () => {
      if (graceTimer !== null) clearTimeout(graceTimer)
      graceTimer = null
    }
    const close = () => {
      cancelGrace()
      overBubble = false
      held = null
      if (!current) return
      current = null
      setShown(null)
    }
    const startGrace = () => {
      cancelGrace()
      if (!current) return
      graceTimer = setTimeout(() => {
        graceTimer = null
        if (current?.pill !== held) close()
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
      keyboardFocus.endScroll()
      open(target)
    }
    // Sur la bulle aussi : le clic suivant atteint l'événement qu'elle couvrait.
    const onPointerDown = () => {
      keyboardFocus.endScroll()
      closeAndMute()
    }

    const onFocusIn = (event: FocusEvent) => {
      const target = targetAt(event.target)
      if (!target || !keyboardFocus.isNavigation(target.pill)) return
      keyboardFocus.startScroll()
      held = target.pill
      open(target)
    }
    const onFocusOut = (event: FocusEvent) => {
      if (event.target === held) held = null
      if (!current || event.target !== current.pill) return
      if (hovered !== current.pill && !overBubble) close()
    }

    const onWheel = (event: WheelEvent) => {
      keyboardFocus.endScroll()
      if (!inBubble(event.target)) return
      // Zoom de la frise raté de peu : il ne doit pas zoomer la page.
      if (event.ctrlKey || event.metaKey) event.preventDefault()
      close()
    }
    const onScroll = (event: Event) => {
      // La frise, la page ou un conteneur parent : tout ce qui déplace les événements.
      if (!(event.target instanceof Node) || !event.target.contains(scroller)) return
      lastScrollAt = performance.now()
      if (!keyboardFocus.ownsScroll(lastScrollAt)) {
        close()
        return
      }
      if (current && bubbleRef.current) {
        placeBubble(bubbleRef.current, current.anchor, scroller, gutterPx)
      }
    }

    root.addEventListener('pointerover', onPointerOver)
    root.addEventListener('pointerout', onPointerOut)
    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('pointerdown', onPointerDown)
    // Entrée ou Espace sur l'événement : un clic sans appui.
    root.addEventListener('click', closeAndMute)
    root.addEventListener('focusin', onFocusIn)
    root.addEventListener('focusout', onFocusOut)
    root.addEventListener('wheel', onWheel, { passive: false })
    // `scroll` ne remonte pas : seule la capture voit celui des conteneurs parents.
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', close)
    return () => {
      cancelGrace()
      keyboardFocus.dispose()
      dismissRef.current = () => {}
      root.removeEventListener('pointerover', onPointerOver)
      root.removeEventListener('pointerout', onPointerOut)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('click', closeAndMute)
      root.removeEventListener('focusin', onFocusIn)
      root.removeEventListener('focusout', onFocusOut)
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
