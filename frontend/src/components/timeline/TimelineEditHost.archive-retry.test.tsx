import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  chooseArchive,
  expectArchivedOnTimeline,
  renderAndOpenDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'

/** #600 — Nouvel essai après un conflit de version, dans la même fenêtre. */

beforeEach(startServer)
afterEach(stopServer)

describe('#600 TimelineEditHost — nouvel essai après un conflit', () => {
  it('retries with the refreshed version and archives', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    const dialog = await chooseArchive(user, drawer)
    const renamed = 'Garantie chaudière prolongée'
    server.stored = { ...server.stored, title: renamed, version: 8 }
    await user.click(screen.getByTestId('event-archive-confirm-button'))
    await within(dialog).findByRole('alert')
    // Le nouveau titre prouve que la frise a reçu les données rafraîchies.
    await waitFor(() => expectArchivedOnTimeline(renamed, false))

    await user.click(screen.getByTestId('event-archive-confirm-button'))

    expect(await screen.findByText('Événement archivé')).toBeInTheDocument()
    expect(server.writes.map((write) => write.body)).toEqual([
      { archived: true, version: 3 },
      { archived: true, version: 8 },
    ])
    await waitFor(() => expectArchivedOnTimeline(renamed, true))
  })
})
