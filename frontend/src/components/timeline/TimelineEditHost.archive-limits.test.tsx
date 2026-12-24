import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { onlineManager } from '@tanstack/react-query'
import { AxiosError, type AxiosAdapter } from 'axios'
import toast from 'react-hot-toast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TITLE,
  chooseArchive,
  expectArchivedOnTimeline,
  pill,
  renderAndOpenDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'
import apiClient from '@/services/apiClient'
import type { Product } from '@/types/product'

/**
 * #600 — Archivage depuis le détail quand tout ne va pas bien : réseau coupé, relecture en
 * échec, événement parti, erreur déjà dite par le message global.
 */

const GONE = "Cet événement n'est plus affiché ici : il a été modifié ou supprimé ailleurs."

beforeEach(startServer)
afterEach(() => {
  act(() => onlineManager.setOnline(true))
  stopServer()
})

/** Remplace l'adaptateur en gardant l'ancien à portée. */
function intercept(replace: (next: AxiosAdapter) => AxiosAdapter) {
  apiClient.defaults.adapter = replace(apiClient.defaults.adapter as AxiosAdapter)
}

/** Les listes de produits lues à partir de maintenant n'ont plus d'événement. */
function emptyProducts() {
  intercept((next) => async (config) => {
    const response = await next(config)
    if (!config.url?.endsWith('/products')) return response
    const products = (response.data as Product[]).map((product) => ({ ...product, events: [] }))
    return { ...response, data: products }
  })
}

/** Une coupure puis un retour du réseau : la frise relit ses données. */
function reconnect() {
  act(() => onlineManager.setOnline(false))
  act(() => onlineManager.setOnline(true))
}

const confirmButton = () => screen.getByTestId('event-archive-confirm-button')

describe('#600 TimelineEditHost — limites de l’archivage depuis le détail', () => {
  it('hors ligne : le message s’affiche, la fenêtre se ferme, rien ne part au retour du réseau', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    const dialog = await chooseArchive(user, drawer)
    const sent = vi.fn()
    intercept((next) => async (config) => {
      if (config.method === 'patch') sent()
      if (!onlineManager.isOnline()) throw new AxiosError('Network Error', 'ERR_NETWORK', config)
      return next(config)
    })
    act(() => onlineManager.setOnline(false))

    await user.click(confirmButton())

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      "L'archivage a échoué. Réessaie.",
    )
    await user.click(screen.getByTestId('event-archive-cancel'))
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    act(() => onlineManager.setOnline(true))
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(sent).toHaveBeenCalledTimes(1)
    expect(server.writes).toEqual([])
    expectArchivedOnTimeline(TITLE, false)
  })

  it.each(['archiver', 'désarchiver'])(
    '%s, conflit et relecture en échec : le message ne dit pas « rafraîchies »',
    async (action) => {
      server.stored = { ...server.stored, archived: action === 'désarchiver' }
      const { user, drawer } = await renderAndOpenDetail()
      server.stored = { ...server.stored, version: 8 }
      intercept((next) => async (config) => {
        if (config.method === 'get') throw new AxiosError('Network Error', 'ERR_NETWORK', config)
        return next(config)
      })

      if (action === 'archiver') {
        await chooseArchive(user, drawer)
        await user.click(confirmButton())
      } else {
        await user.click(within(drawer).getByTestId('event-drawer-unarchive'))
      }

      expect(
        await screen.findByText(
          'Cet événement a été modifié ailleurs. Recharge la page, puis réessaie.',
        ),
      ).toBeInTheDocument()
      expect(screen.queryByText(/rafraîchies/)).not.toBeInTheDocument()
    },
  )

  it('événement parti pendant la confirmation : la fenêtre le dit et ne propose que de fermer', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    const dialog = await chooseArchive(user, drawer)
    emptyProducts()

    reconnect()

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(GONE)
    expect(screen.queryByTestId('event-archive-confirm-button')).not.toBeInTheDocument()
    expect(screen.getByTestId('event-archive-cancel')).toHaveTextContent('Fermer')
    expect(server.writes).toEqual([])
  })

  it('désarchiver un événement parti : rien n’est envoyé, un message le dit', async () => {
    server.stored = { ...server.stored, archived: true }
    const { user, drawer } = await renderAndOpenDetail()
    emptyProducts()
    reconnect()
    await waitFor(() => expect(pill(TITLE)).toBeUndefined())

    await user.click(within(drawer).getByTestId('event-drawer-unarchive'))

    expect(await screen.findByText(GONE)).toBeInTheDocument()
    expect(server.writes).toEqual([])
  })

  it.each([400, 401, 500])(
    'archiver, %i : le message global seul, fenêtre fermée',
    async (status) => {
      const { user, drawer } = await renderAndOpenDetail()
      const dialog = await chooseArchive(user, drawer)
      intercept((next) => async (config) => {
        if (config.method === 'get') return next(config)
        const response = { data: {}, status, statusText: '', headers: {}, config }
        throw new AxiosError(`HTTP ${status}`, undefined, config, null, response)
      })
      const toastError = vi.spyOn(toast, 'error')

      await user.click(confirmButton())

      await waitFor(() => expect(dialog).not.toBeInTheDocument())
      expect(toastError).toHaveBeenCalledTimes(1)
      expect(screen.queryByText("L'archivage a échoué. Réessaie.")).not.toBeInTheDocument()
      expectArchivedOnTimeline(TITLE, false)
    },
  )

  it('focus rendu à la frise : un changement d’onglet ne le lui retire pas', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    await chooseArchive(user, drawer)
    emptyProducts()
    await user.click(confirmButton())
    const timeline = screen.getByTestId('timeline-view')
    await waitFor(() => expect(timeline).toHaveFocus())

    // Le navigateur émet `blur` sans changer l'élément actif.
    fireEvent.blur(timeline)
    expect(timeline).toHaveFocus()
    expect(timeline).toHaveAttribute('tabindex', '-1')

    act(() => screen.getByTestId('timeline-fullscreen').focus())
    expect(timeline).not.toHaveAttribute('tabindex')
  })
})
