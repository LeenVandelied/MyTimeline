import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { TimelineActionSheet } from './TimelineActionSheet'
import { TimelineBottomSheet } from './TimelineBottomSheet'
import { TimelineLandscapeDrawer } from './TimelineLandscapeDrawer'
import type { PositionedEvent } from './zoom'

/**
 * #729 — Les trois feuilles de la frise (détail mobile, actions, tiroir paysage)
 * écoutent Échap sur le document. Une couche superposée (liste ou menu Radix) consomme
 * Échap en CAPTURE par `preventDefault` : la feuille ne doit pas se fermer sur cette
 * même frappe, comme le piège de focus depuis #618.
 *
 * La couche superposée est une couche de test qui imite `DismissableLayer` : écouteur
 * de capture sur le document, `preventDefault` tant qu'elle est ouverte, puis elle se
 * retire. Le second Échap part donc sans couche et doit fermer la feuille.
 */

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const EVENT: PositionedEvent = {
  id: 'e1',
  title: 'Péremption lait',
  start: '2026-07-10',
  end: '2026-07-14',
  allDay: true,
  resourceId: 'p1',
  color: '#3B62D4',
  extendedProps: {
    productId: 'p1',
    productName: 'Lait bio',
    category: 'Frais',
    type: 'duration',
  },
  leftPx: 0,
  widthPx: 100,
  status: 'upcoming',
}

let removeLayer: (() => void) | null = null

/** Couche superposée ouverte : consomme le prochain Échap puis se ferme. */
function openOverlayLayer() {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    removeLayer?.()
  }
  document.addEventListener('keydown', onKey, true)
  removeLayer = () => {
    document.removeEventListener('keydown', onKey, true)
    removeLayer = null
  }
}

afterEach(() => removeLayer?.())

/** Premier Échap consommé par la couche, second libre : la feuille ne se ferme qu'au second. */
function expectClosesOnlyOnFreeEscape(onClose: ReturnType<typeof vi.fn>) {
  openOverlayLayer()
  fireEvent.keyDown(document.body, { key: 'Escape' })
  expect(onClose).not.toHaveBeenCalled()

  fireEvent.keyDown(document.body, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
}

describe('#729 feuilles de la frise : Échap déjà consommé', () => {
  it('feuille de détail mobile : un Échap déjà consommé ne la ferme pas, un Échap libre la ferme', () => {
    const onClose = vi.fn()
    render(<TimelineBottomSheet event={EVENT} locale="fr-FR" onClose={onClose} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expectClosesOnlyOnFreeEscape(onClose)
  })

  it("feuille d'actions : un Échap déjà consommé ne la ferme pas, un Échap libre la ferme", () => {
    const onClose = vi.fn()
    render(<TimelineActionSheet event={EVENT} onClose={onClose} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expectClosesOnlyOnFreeEscape(onClose)
  })

  it('tiroir paysage : un Échap déjà consommé ne le ferme pas, un Échap libre le ferme', () => {
    const onClose = vi.fn()
    render(<TimelineLandscapeDrawer event={EVENT} locale="fr-FR" onClose={onClose} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expectClosesOnlyOnFreeEscape(onClose)
  })
})
