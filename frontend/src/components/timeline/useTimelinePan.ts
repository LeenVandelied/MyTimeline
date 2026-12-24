'use client'

import { RefObject, useEffect } from 'react'

/**
 * #598 — Déplacement horizontal de la frise de bureau en la faisant glisser à la souris.
 *
 * Pose `data-panning="true"` sur le conteneur pendant le glissement seulement (seuil
 * franchi). Contrat lu par le CSS (main fermée) et par la bulle de survol (#599).
 *
 * Doigt et stylet gardent le défilement natif. L'appui n'est jamais annulé
 * (`preventDefault`) : la pastille perdrait le focus que le tiroir lui rend en se fermant.
 */

/** Écart horizontal (px) depuis l'appui : en dessous c'est un clic, dès ce seuil un glissement. */
const PAN_THRESHOLD_PX = 5
/** Masque du bouton principal dans `PointerEvent.buttons`. */
const PRIMARY_BUTTON_MASK = 1
/** Épaisseur (px) écartée pour une barre superposée, dont le navigateur ne donne pas la taille. */
const OVERLAY_SCROLLBAR_PX = 16
/** Titres de catégorie et de produit : ils plient au clic et ne tirent jamais la frise. */
const HEADS_SELECTOR = '[data-testid="timeline-group-head"], [data-testid="timeline-resource-head"]'

interface PanGesture {
  pointerId: number
  /** Abscisse jusqu'à laquelle la frise a déjà suivi : celle de l'appui avant le seuil. */
  x: number
  panning: boolean
}

/**
 * La barre de défilement native n'a pas de nœud : l'appui vise le conteneur, en bas de sa boîte.
 * Superposée (macOS), elle ne réserve aucune hauteur : on écarte alors une bande de son épaisseur.
 */
function isOnScrollbar(el: HTMLElement, event: PointerEvent): boolean {
  if (event.target !== el) return false
  let thickness = el.offsetHeight - el.clientHeight
  if (thickness === 0 && el.scrollWidth > el.clientWidth) thickness = OVERLAY_SCROLLBAR_PX
  return event.clientY >= el.getBoundingClientRect().bottom - thickness
}

export function useTimelinePan(scrollRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let gesture: PanGesture | null = null
    let clickTimer: ReturnType<typeof setTimeout> | null = null

    const allowClick = () => {
      if (clickTimer !== null) clearTimeout(clickTimer)
      clickTimer = null
    }
    const reset = () => {
      gesture = null
      el.removeAttribute('data-panning')
    }
    /** Relâchement : le clic du navigateur suit dans la même tâche, le drapeau tombe après elle. */
    const release = () => {
      const wasPanning = gesture?.panning ?? false
      reset()
      if (wasPanning) clickTimer = setTimeout(allowClick, 0)
    }

    const onPointerDown = (event: PointerEvent) => {
      allowClick()
      if (event.pointerType !== 'mouse') return
      reset()
      if (event.button !== 0 || isOnScrollbar(el, event)) return
      if (event.target instanceof Element && event.target.closest(HEADS_SELECTOR)) return
      gesture = { pointerId: event.pointerId, x: event.clientX, panning: false }
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      // Bouton relâché sans que la page l'ait su (hors de la fenêtre).
      if ((event.buttons & PRIMARY_BUTTON_MASK) === 0) {
        release()
        return
      }
      if (!gesture.panning) {
        if (Math.abs(event.clientX - gesture.x) < PAN_THRESHOLD_PX) return
        gesture.panning = true
        // Pas de capture dès l'appui : elle redirigerait le clic vers le conteneur et plus
        // aucun événement ne s'ouvrirait.
        el.setPointerCapture(event.pointerId)
        el.setAttribute('data-panning', 'true')
      }
      // De proche en proche, pour qu'un zoom à la molette en cours de geste ne fasse pas
      // sauter la frise. Pas entier : `scrollLeft` peut s'arrondir au pixel, le reste est
      // gardé dans `gesture.x` pour le mouvement suivant.
      const step = Math.round(gesture.x - event.clientX)
      if (step === 0) return
      gesture.x -= step
      // #805 — `scroll-behavior:smooth` animerait une affectation de `scrollLeft`.
      el.scrollTo({ left: el.scrollLeft + step, behavior: 'instant' })
    }

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId === gesture?.pointerId) release()
    }
    const onPointerLost = (event: PointerEvent) => {
      if (event.pointerId === gesture?.pointerId) reset()
    }

    const onClickCapture = (event: MouseEvent) => {
      if (clickTimer === null) return
      allowClick()
      event.preventDefault()
      event.stopPropagation()
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('lostpointercapture', onPointerLost)
    el.addEventListener('click', onClickCapture, { capture: true })
    // Sur la fenêtre : avant le seuil le pointeur n'est pas capturé et peut quitter la frise.
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerLost)
    return () => {
      allowClick()
      reset()
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('lostpointercapture', onPointerLost)
      el.removeEventListener('click', onClickCapture, { capture: true })
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerLost)
    }
  }, [scrollRef])
}
