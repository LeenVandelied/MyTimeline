import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { stubProduct, stubProductId, stubProducts } from './support/timeline-stub'

/**
 * #600 — Fiche complète et archivage depuis le panneau de détail de la frise large.
 *
 * Seul un vrai navigateur montre où va le focus quand l'événement quitte la frise, le plein
 * écran réel et la place des boutons. Réseau simulé : un petit serveur tenu par la page, avec
 * contrôle de version. Aucune écriture sur le compte.
 */

test.use({ storageState: sessionState(PROD), viewport: { width: 1440, height: 900 } })

const TARGET = 'S600 Garantie chaudière'
const OTHER = 'S600 Contrôle annuel'
/** Plus long que le délai de grâce de la bulle et que la fin d'un défilement. */
const SETTLE_MS = 700
/** Largeur du tiroir (92vw) sur un écran de 320 px. */
const NARROW_DRAWER_PX = 294

type StubbedEvent = ReturnType<typeof stubProduct>['events'][number] & {
  version: number
  durationValue?: number
  durationUnit?: string
  isRecurring?: boolean
  recurrenceUnit?: string
}

interface Server {
  target: StubbedEvent
  products: { events: StubbedEvent[] }[]
  writes: { method: string; body: unknown }[]
}

/** Frise servie par un état local ; `archived` filtre comme le vrai client, à l'affichage. */
async function startServer(page: Page, archived = false): Promise<Server> {
  const product = stubProduct(1, 'S600 Chaudière gaz', [
    { title: TARGET, type: 'duration', offset: 2, days: 91, archived },
    { title: OTHER, type: 'duration', offset: 10, days: 5, archived },
  ])
  const events: StubbedEvent[] = product.events.map((event) => ({ ...event, version: 3 }))
  Object.assign(events[0], {
    durationValue: 3,
    durationUnit: 'months',
    isRecurring: true,
    recurrenceUnit: 'YEAR',
  })
  const server: Server = {
    target: events[0],
    products: [{ ...product, events }],
    writes: [],
  }
  await stubProducts(page, server.products)
  await page.route(/\/api\/events\/[^/]+$/, async (route) => {
    const request = route.request()
    const body = request.postDataJSON() as { archived?: boolean; version?: number } | null
    server.writes.push({ method: request.method(), body })
    const known = server.products[0].events.includes(server.target)
    if (request.method() === 'DELETE') {
      server.products[0].events = server.products[0].events.filter((e) => e !== server.target)
      await route.fulfill({ status: 204 })
    } else if (!known) {
      await route.fulfill({ status: 404, json: { message: 'Not found' } })
    } else if (body?.version !== server.target.version) {
      await route.fulfill({
        status: 409,
        json: {
          error: 'Conflict',
          serverVersion: server.target.version,
          serverEvent: server.target,
        },
      })
    } else {
      server.target.archived = body?.archived === true
      server.target.version += 1
      await route.fulfill({ status: 200, json: server.target })
    }
  })
  await ensureAuthenticated(page)
  return server
}

const pill = (page: Page, title: string): Locator =>
  page.locator(`[data-testid="timeline-event"][data-event-title="${title}"]`)
const bubble = (page: Page) => page.getByTestId('timeline-event-tooltip')
const dialog = (page: Page) => page.getByTestId('event-archive-confirm')
const toast = (page: Page, text: string) =>
  page.locator('#_rht_toaster').getByRole('status').filter({ hasText: text })

async function openTimeline(page: Page, locale = 'fr'): Promise<void> {
  await page.goto(`/${locale}/timeline`, { waitUntil: 'domcontentloaded' })
  await expect(pill(page, TARGET)).toBeVisible()
}

async function openDetail(page: Page): Promise<Locator> {
  await pill(page, TARGET).click()
  const drawer = page.getByTestId('timeline-drawer')
  await expect(drawer).toBeVisible()
  return drawer
}

async function chooseArchive(page: Page): Promise<void> {
  await openDetail(page)
  await page.getByTestId('event-drawer-archive').click()
  await expect(dialog(page)).toBeVisible()
}

/** L'événement est parti, le focus est sur la frise et aucune bulle ne s'ouvre seule. */
async function expectFocusOnTimeline(page: Page): Promise<void> {
  await expect(pill(page, TARGET)).toHaveCount(0)
  await expect(page.getByTestId('timeline-view')).toBeFocused()
  await page.waitForTimeout(SETTLE_MS)
  await expect(page.getByTestId('timeline-view')).toBeFocused()
  await expect(bubble(page)).toHaveCount(0)
}

test.describe('#600 — fiche complète et archivage depuis le détail', () => {
  test('la fiche donne durée et récurrence ; annuler rend le focus à l’événement', async ({
    page,
  }) => {
    const server = await startServer(page)
    await openTimeline(page)

    const drawer = await openDetail(page)
    await expect(drawer.locator('.mt-drawer__k')).toHaveText([
      'Produit',
      'Catégorie',
      'Début',
      'Fin',
      'Durée',
      'Récurrence',
      'Statut',
    ])
    await expect(drawer).toContainText('3 mois')
    await expect(drawer).toContainText('récurrent chaque année')

    await page.getByTestId('event-drawer-archive').click()
    await expect(drawer).toHaveCount(0)
    await page.getByTestId('event-archive-cancel').click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(pill(page, TARGET)).toBeFocused()
    await page.waitForTimeout(SETTLE_MS)
    await expect(bubble(page)).toHaveCount(0)
    expect(server.writes).toEqual([])
  })

  for (const how of ['souris', 'clavier'] as const) {
    test(`archiver (${how}) : l’événement quitte la frise, message, focus sur la frise`, async ({
      page,
    }) => {
      const server = await startServer(page)
      await openTimeline(page)

      if (how === 'souris') {
        await chooseArchive(page)
        // Double clic : une seule écriture.
        await page.getByTestId('event-archive-confirm-button').dblclick()
      } else {
        await pill(page, TARGET).focus()
        await page.keyboard.press('Enter')
        await expect(page.getByTestId('timeline-drawer-close')).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(page.getByTestId('event-drawer-archive')).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(page.getByTestId('event-archive-cancel')).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(page.getByTestId('event-archive-confirm-button')).toBeFocused()
        await page.keyboard.press('Enter')
      }

      await expect(toast(page, 'Événement archivé')).toBeVisible()
      await expect(dialog(page)).toHaveCount(0)
      await expectFocusOnTimeline(page)
      await expect(pill(page, OTHER)).toHaveCount(1)
      expect(server.writes).toEqual([{ method: 'PATCH', body: { archived: true, version: 3 } }])
    })
  }

  test('en plein écran, la confirmation s’ouvre une fois le plein écran quitté', async ({
    page,
  }) => {
    await startServer(page)
    await openTimeline(page)
    const isFullscreen = () => page.evaluate(() => document.fullscreenElement !== null)
    await page.getByTestId('timeline-fullscreen').click()
    await expect.poll(isFullscreen).toBe(true)

    await openDetail(page)
    expect(await isFullscreen(), 'le détail est peint dans la frise').toBe(true)
    // Note l'état du plein écran à l'instant où la confirmation entre dans la page.
    const seen = await page.evaluateHandle(() => {
      const log: boolean[] = []
      new MutationObserver(() => {
        if (log.length === 0 && document.querySelector('[data-testid="event-archive-confirm"]'))
          log.push(document.fullscreenElement !== null)
      }).observe(document.body, { childList: true, subtree: true })
      return log
    })
    await page.getByTestId('event-drawer-archive').click()
    await expect(dialog(page)).toBeVisible()
    expect(await seen.jsonValue(), 'plein écran à l’ouverture').toEqual([false])
    expect(
      await dialog(page).evaluate((el) => el.contains(document.activeElement)),
      'focus dans la confirmation',
    ).toBe(true)
  })

  test('Désarchiver depuis le détail du produit : immédiat, l’événement redevient actif', async ({
    page,
  }) => {
    const server = await startServer(page, true)
    await page.goto(`/fr/products/${stubProductId(1)}`, { waitUntil: 'domcontentloaded' })
    await page.getByTestId('product-detail-filter-archived').click()
    await expect(pill(page, TARGET)).toHaveAttribute('data-archived', 'true')

    await openDetail(page)
    await expect(page.getByTestId('event-drawer-archive')).toHaveCount(0)
    await page.getByTestId('event-drawer-unarchive').click()

    await expect(toast(page, 'Événement désarchivé')).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
    await expectFocusOnTimeline(page)
    expect(server.writes).toEqual([{ method: 'PATCH', body: { archived: false, version: 3 } }])

    await page.getByTestId('product-detail-filter-active').click()
    await expect(pill(page, TARGET)).toHaveCount(1)
    await expect(pill(page, TARGET)).not.toHaveAttribute('data-archived', 'true')
  })

  test('modifié ailleurs : la fenêtre le dit, un nouvel essai passe', async ({ page }) => {
    const server = await startServer(page)
    await openTimeline(page)
    await chooseArchive(page)
    server.target.version = 8

    await page.getByTestId('event-archive-confirm-button').click()
    await expect(dialog(page).getByRole('alert')).toHaveText(
      'Cet événement a été modifié ailleurs. Les données ont été rafraîchies, réessaie.',
    )
    await expect(page.getByTestId('event-archive-confirm-button')).toBeFocused()

    await page.getByTestId('event-archive-confirm-button').click()
    await expect(toast(page, 'Événement archivé')).toBeVisible()
    await expectFocusOnTimeline(page)
    expect(server.writes.map((write) => write.body)).toEqual([
      { archived: true, version: 3 },
      { archived: true, version: 8 },
    ])
  })

  test('supprimé ailleurs : la fenêtre le dit et ne propose plus que de fermer', async ({
    page,
  }) => {
    const server = await startServer(page)
    await openTimeline(page)
    await chooseArchive(page)
    server.products[0].events.splice(0, 1)

    await page.getByTestId('event-archive-confirm-button').click()
    await expect(dialog(page).getByRole('alert')).toHaveText("Cet événement n'existe plus.")
    await expect(page.getByTestId('event-archive-confirm-button')).toHaveCount(0)
    await expect(page.getByTestId('event-archive-cancel')).toHaveText('Fermer')
    await page.getByTestId('event-archive-cancel').click()
    await expect(dialog(page)).toHaveCount(0)
    await expectFocusOnTimeline(page)
  })

  // La frise du produit disparaît avec son dernier événement : le focus va à son titre.
  const LAST_EVENT: { how: string; archived: boolean; act: (page: Page) => Promise<void> }[] = [
    {
      how: 'archivé depuis le détail, au clavier',
      archived: false,
      act: async (page) => {
        await pill(page, TARGET).focus()
        await page.keyboard.press('Enter')
        await expect(page.getByTestId('timeline-drawer-close')).toBeFocused()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await expect(page.getByTestId('event-archive-cancel')).toBeFocused()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
      },
    },
    {
      how: 'désarchivé depuis le détail',
      archived: true,
      act: async (page) => {
        await openDetail(page)
        await page.getByTestId('event-drawer-unarchive').click()
      },
    },
    {
      how: 'désarchivé depuis l’historique',
      archived: true,
      act: async (page) => {
        await page.locator('[data-testid^="product-detail-unarchive-"]').click()
      },
    },
    {
      how: 'archivé par le formulaire',
      archived: false,
      act: async (page) => {
        await openDetail(page)
        await page.getByTestId('event-drawer-edit').click()
        // La case est masquée, c'est son interrupteur (le libellé) qui se clique.
        await page
          .getByTestId('event-form-archived-toggle')
          .locator('xpath=ancestor::label[1]')
          .click()
        await page.getByTestId('event-archive-confirm-button').click()
        await page.getByTestId('event-form-submit').click()
      },
    },
    {
      how: 'supprimé',
      archived: false,
      act: async (page) => {
        await openDetail(page)
        await page.getByTestId('event-drawer-edit').click()
        await page.getByTestId('event-form-delete').click()
        await page.getByTestId('delete-confirm-button').click()
      },
    },
  ]
  for (const { how, archived, act } of LAST_EVENT) {
    test(`dernier événement du produit ${how} : focus sur le titre de la frise`, async ({
      page,
    }) => {
      const server = await startServer(page, archived)
      server.products[0].events.splice(1, 1)
      await page.goto(`/fr/products/${stubProductId(1)}`, { waitUntil: 'domcontentloaded' })
      if (archived) await page.getByTestId('product-detail-filter-archived').click()
      await expect(pill(page, TARGET)).toBeVisible()

      await act(page)

      const title = page.getByRole('heading', { name: 'Frise du produit' })
      await expect(page.getByTestId('product-detail-timeline-empty')).toBeVisible()
      await expect(title).toBeFocused()
      await page.waitForTimeout(SETTLE_MS)
      await expect(title).toBeFocused()
      if (how.endsWith('clavier')) {
        await expect(title).toHaveCSS('outline-style', 'solid')
        await expect(title).toHaveCSS('outline-width', '2px')
      }
    })
  }

  test('changer de filtre vide la frise du produit et laisse le focus sur l’onglet', async ({
    page,
  }) => {
    await startServer(page)
    await page.goto(`/fr/products/${stubProductId(1)}`, { waitUntil: 'domcontentloaded' })
    await expect(pill(page, TARGET)).toBeVisible()

    await page.getByTestId('product-detail-filter-archived').click()

    await expect(page.getByTestId('product-detail-timeline-empty')).toBeVisible()
    await page.waitForTimeout(SETTLE_MS)
    await expect(page.getByRole('tab', { selected: true })).toBeFocused()
  })

  for (const archived of [false, true]) {
    test(`en allemand, tiroir de 320 px, ${archived ? 'Désarchiver' : 'Archiver'} : rien ne déborde`, async ({
      page,
    }) => {
      await startServer(page, archived)
      if (archived) {
        await page.goto(`/de/products/${stubProductId(1)}`, { waitUntil: 'domcontentloaded' })
        await page.getByTestId('product-detail-filter-archived').click()
      } else {
        await openTimeline(page, 'de')
      }
      const drawer = await openDetail(page)
      // Sous 640 px, la frise large laisse place à celle du téléphone : seul le tiroir est rétréci.
      await drawer.evaluate((el, px) => {
        el.style.width = `${px}px`
      }, NARROW_DRAWER_PX)

      const measured = await drawer.evaluate((el) => {
        const frame = el.getBoundingClientRect()
        return {
          // La croix agrandit exprès sa zone de toucher au-delà de son cadre.
          overflow: [el, ...el.querySelectorAll(':not(.mt-drawer__close)')]
            .filter((node) => node.scrollWidth > node.clientWidth + 1 && node.clientWidth > 0)
            .map((node) => node.className.toString()),
          buttons: Array.from(el.querySelectorAll('.mt-drawer__action'), (button) => {
            const box = button.getBoundingClientRect()
            return {
              inside: box.left >= frame.left && box.right <= frame.right,
              tall: box.height >= 44,
            }
          }),
        }
      })
      expect(measured).toEqual({
        overflow: [],
        buttons: [
          { inside: true, tall: true },
          { inside: true, tall: true },
        ],
      })
    })
  }
})
