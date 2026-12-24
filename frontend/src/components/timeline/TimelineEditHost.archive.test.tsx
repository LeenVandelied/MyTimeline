import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  TITLE,
  chooseArchive,
  expectArchivedOnTimeline,
  openDetail,
  renderAndOpenDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'

/** #600 — Archiver et désarchiver depuis le panneau de détail (montage : `timelineArchive`). */

const CONFLICT_MESSAGE =
  'Cet événement a été modifié ailleurs. Les données ont été rafraîchies, réessaie.'

beforeEach(startServer)
afterEach(stopServer)

describe('#600 TimelineEditHost — archiver depuis le panneau de détail', () => {
  it('asks for confirmation and writes nothing on cancel', async () => {
    const { user, drawer } = await renderAndOpenDetail()

    await chooseArchive(user, drawer)
    expect(server.writes, 'avant toute réponse').toEqual([])
    await user.click(screen.getByTestId('event-archive-cancel'))
    await waitFor(() =>
      expect(screen.queryByTestId('event-archive-confirm')).not.toBeInTheDocument(),
    )

    // L'événement est toujours là, actif : son panneau propose encore Archiver.
    const reopened = await openDetail(user)
    expect(within(reopened).getByTestId('event-drawer-archive')).toBeInTheDocument()
    expectArchivedOnTimeline(TITLE, false)
    expect(server.writes, 'après annulation').toEqual([])
  })

  it('archives on confirm, refreshes the timeline and shows a toast', async () => {
    const { user, drawer } = await renderAndOpenDetail()

    await chooseArchive(user, drawer)
    await user.click(screen.getByTestId('event-archive-confirm-button'))

    expect(await screen.findByText('Événement archivé')).toBeInTheDocument()
    // Une seule écriture, donc aucune suppression.
    expect(server.writes).toEqual([
      { method: 'patch', url: '/events/evt-1', body: { archived: true, version: 3 } },
    ])
    await waitFor(() => expectArchivedOnTimeline(TITLE, true))
    expect(screen.queryByTestId('event-archive-confirm')).not.toBeInTheDocument()
  })

  it('keeps the dialog open with a message when archiving fails', async () => {
    const { user, drawer } = await renderAndOpenDetail()
    const dialog = await chooseArchive(user, drawer)
    // Modifié ailleurs entre-temps : la version 3 affichée est périmée.
    const renamed = 'Garantie chaudière prolongée'
    server.stored = { ...server.stored, title: renamed, version: 8 }

    await user.click(screen.getByTestId('event-archive-confirm-button'))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(CONFLICT_MESSAGE)
    expect(dialog).toBeInTheDocument()
    expect(screen.queryByText('Événement archivé')).not.toBeInTheDocument()
    await waitFor(() => expectArchivedOnTimeline(renamed, false))
    expect(server.stored.archived).toBe(false)
  })

  it('offers Unarchive on an archived event and applies it at once', async () => {
    server.stored = { ...server.stored, archived: true }
    const { user, drawer } = await renderAndOpenDetail()
    expectArchivedOnTimeline(TITLE, true)

    const unarchive = within(drawer).queryByTestId('event-drawer-unarchive')
    expect(unarchive, 'bouton Désarchiver du panneau').toBeInTheDocument()
    expect(unarchive).toHaveTextContent('Désarchiver')
    expect(within(drawer).queryByTestId('event-drawer-archive')).not.toBeInTheDocument()
    await user.click(unarchive!)

    // Aucun autre clic : l'événement redevient actif sans question.
    await waitFor(() => expectArchivedOnTimeline(TITLE, false))
    expect(screen.queryByTestId('event-archive-confirm')).not.toBeInTheDocument()
    expect(server.writes).toEqual([
      { method: 'patch', url: '/events/evt-1', body: { archived: false, version: 3 } },
    ])
  })
})
