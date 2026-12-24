import { screen, waitFor, within } from '@testing-library/react'
import { AxiosError, type AxiosAdapter } from 'axios'
import toast from 'react-hot-toast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TITLE,
  chooseArchive,
  expectArchivedOnTimeline,
  renderAndOpenDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'
import apiClient from '@/services/apiClient'

/**
 * #600 — Un refus d'archivage (403) et tout échec de désarchivage se disent une seule fois.
 * Les autres échecs d'archivage : `TimelineEditHost.archive-limits.test.tsx`.
 */

beforeEach(startServer)
afterEach(stopServer)

/** Les écritures échouent avec ce statut, les lectures passent. */
function failWrites(status: number) {
  const reads = apiClient.defaults.adapter as AxiosAdapter
  apiClient.defaults.adapter = async (config) => {
    if (config.method === 'get') return reads(config)
    const response = { data: {}, status, statusText: '', headers: {}, config }
    throw new AxiosError(`HTTP ${status}`, undefined, config, null, response)
  }
  return vi.spyOn(toast, 'error')
}

describe('#600 TimelineEditHost — échec dit une seule fois', () => {
  it('archiver, 403 : la cause est dans la fenêtre, sans message global', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    const dialog = await chooseArchive(user, drawer)
    const toastError = failWrites(403)

    await user.click(screen.getByTestId('event-archive-confirm-button'))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      "Action refusée : tu n'as pas l'autorisation de modifier cet événement.",
    )
    expect(toastError).not.toHaveBeenCalled()
    expectArchivedOnTimeline(TITLE, false)
  })

  it.each([
    [403, "Action refusée : tu n'as pas l'autorisation de modifier cet événement."],
    [404, "Cet événement n'existe plus."],
    [409, /^Cet événement a été modifié ailleurs\./],
    [500, /^Erreur serveur\./],
    [503, 'Le désarchivage a échoué. Réessaie.'],
  ])('désarchiver, %i : un seul message', async (status, message) => {
    server.stored = { ...server.stored, archived: true }
    const { user, drawer } = await renderAndOpenDetail()
    const toastError = failWrites(status)

    await user.click(within(drawer).getByTestId('event-drawer-unarchive'))

    expect(await screen.findByText(message)).toBeInTheDocument()
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(1))
    expectArchivedOnTimeline(TITLE, true)
  })
})
