import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useFocusAfterRemoval } from './useFocusAfterRemoval'

/**
 * #857 — Logique PROPRE du hook. Ce test ne simule PAS Radix : l'enchaînement réel des
 * fermetures est prouvé en E2E (`e2e/sprint-113-focus-return.spec.ts`).
 */

const LIST = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
const domId = (id: string) => `row-${id}`

function autoFocusEvent(): Event {
  return new Event('focusScope.autoFocus', { cancelable: true })
}

function mountButton(id: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.id = id
  document.body.appendChild(button)
  return button
}

/** Monte les lignes encore présentes à la fermeture, le repli et le hook. */
function setup(present: string[]) {
  const rows = new Map(present.map((id) => [id, mountButton(domId(id))]))
  const fallback = mountButton('fallback')
  const { result } = renderHook(() => useFocusAfterRemoval(domId, { current: fallback }))
  return { rows, fallback, result }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useFocusAfterRemoval', () => {
  it('pose le focus sur la ligne suivante et annule le défaut Radix', () => {
    const { rows, result } = setup(['a', 'c', 'd'])
    result.current.armFocus(LIST, 'b')

    const close = autoFocusEvent()
    result.current.onCloseAutoFocus(close)

    expect(document.activeElement).toBe(rows.get('c'))
    expect(close.defaultPrevented).toBe(true)
  })

  it('ne sert qu’une fois : une seconde fermeture ne reprend pas le focus', () => {
    const { fallback, result } = setup(['a', 'c', 'd'])
    result.current.armFocus(LIST, 'b')
    result.current.onCloseAutoFocus(autoFocusEvent())

    fallback.focus()
    const second = autoFocusEvent()
    result.current.onCloseAutoFocus(second)

    expect(document.activeElement).toBe(fallback)
    expect(second.defaultPrevented).toBe(false)
  })

  it('voisine disparue elle aussi : focus sur la suivante encore présente', () => {
    const { rows, result } = setup(['a', 'd'])
    result.current.armFocus(LIST, 'b')
    result.current.onCloseAutoFocus(autoFocusEvent())

    expect(document.activeElement).toBe(rows.get('d'))
  })

  it('élément retiré absent de la liste affichée : focus sur le repli', () => {
    const { fallback, result } = setup(['a', 'b', 'c', 'd'])
    result.current.armFocus(LIST, 'inconnu')
    result.current.onCloseAutoFocus(autoFocusEvent())

    expect(document.activeElement).toBe(fallback)
  })
})
