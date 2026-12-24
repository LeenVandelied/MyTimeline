import { waitFor, within } from '@testing-library/react'
import { AxiosError, type AxiosAdapter } from 'axios'
import toast from 'react-hot-toast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TITLE,
  expectArchivedOnTimeline,
  renderAndOpenDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'
import apiClient from '@/services/apiClient'
import productsMessages from '../../../public/locales/fr/products.json'

/** Désarchivage depuis le panneau refusé par le quota d'événements de la formule (402). */

// Tant que la clé manque, next-intl rend son chemin : c'est lui qui est alors attendu.
const QUOTA_MESSAGE =
  (productsMessages.detail as Record<string, unknown>).unarchiveQuota ??
  'products.detail.unarchiveQuota'
const GENERIC = 'Le désarchivage a échoué. Réessaie.'

beforeEach(() => {
  startServer()
  server.stored = { ...server.stored, archived: true }
})
afterEach(stopServer)

async function unarchiveRefused(data: unknown) {
  const { user, drawer } = await renderAndOpenDetail()
  const reads = apiClient.defaults.adapter as AxiosAdapter
  apiClient.defaults.adapter = async (config) => {
    if (config.method === 'get') return reads(config)
    const response = { data, status: 402, statusText: '', headers: {}, config }
    throw new AxiosError('HTTP 402', undefined, config, null, response)
  }
  const toastError = vi.spyOn(toast, 'error')

  await user.click(within(drawer).getByTestId('event-drawer-unarchive'))

  await waitFor(() => expect(toastError).toHaveBeenCalled())
  return toastError
}

describe('TimelineEditHost : désarchivage et quota', () => {
  it('402 event_quota_exceeded : un seul message, la limite de la formule', async () => {
    const toastError = await unarchiveRefused({
      status: 402,
      error: 'event_quota_exceeded',
      message: 'event quota reached for your plan',
    })

    expect(toastError).toHaveBeenCalledWith(QUOTA_MESSAGE)
    expect(toastError).toHaveBeenCalledTimes(1)
    expectArchivedOnTimeline(TITLE, true)
  })

  it('402 sans ce code : message générique', async () => {
    const toastError = await unarchiveRefused({})

    expect(toastError).toHaveBeenCalledWith(GENERIC)
    expect(toastError).toHaveBeenCalledTimes(1)
    expectArchivedOnTimeline(TITLE, true)
  })
})
