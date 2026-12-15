import type { APIRequestContext } from '@playwright/test'
import { describe, expect, it } from 'vitest'

import { resolveTrashCategory } from '../../e2e/support/seed-cleanup'

/**
 * #705 — la purge de fin de test face à la création concurrente de la catégorie poubelle.
 *
 * Le faux client simule le serveur : liste de catégories, création, et contrainte
 * d'unicité `uq_categories_owner_name` qui rend 500 au perdant d'une course. La course
 * est provoquée sans hasard : une barrière retient les deux lectures initiales jusqu'à
 * ce que les deux purges les aient lancées, donc aucune ne voit la poubelle avant de créer.
 */

interface Category {
  id: string
  name: string
}

interface FakeServer {
  api: APIRequestContext
  created: string[]
  /** Tentatives de création, refusées comprises. */
  attempts: { count: number }
}

function reply(status: number, body: unknown = {}) {
  return { status: () => status, ok: () => status >= 200 && status < 300, json: async () => body }
}

/**
 * `readers` = nombre de lectures initiales à retenir à la barrière (0 = pas de barrière).
 * `createStatus` force le statut de création (ex. 403), sinon la contrainte d'unicité s'applique.
 */
function fakeServer(
  initial: Category[],
  options: { readers?: number; createStatus?: number } = {},
): FakeServer {
  const categories = [...initial]
  const created: string[] = []
  const waiting: (() => void)[] = []
  const attempts = { count: 0 }
  let reads = 0

  const api = {
    async get() {
      const isInitialRead = reads < (options.readers ?? 0)
      reads += 1
      if (isInitialRead) {
        const snapshot = categories.map((c) => ({ ...c }))
        await new Promise<void>((resolve) => {
          waiting.push(resolve)
          if (waiting.length === options.readers) waiting.splice(0).forEach((r) => r())
        })
        return reply(200, snapshot)
      }
      return reply(200, categories)
    },
    async post(_url: string, init: { data: { name: string } }) {
      attempts.count += 1
      if (options.createStatus) return reply(options.createStatus)
      if (categories.some((c) => c.name === init.data.name)) return reply(500)
      const category = { id: `trash-${categories.length + 1}`, name: init.data.name }
      categories.push(category)
      created.push(category.id)
      return reply(201, category)
    },
  }
  return { api: api as unknown as APIRequestContext, created, attempts }
}

describe('#705 — résolution de la catégorie poubelle de la purge', () => {
  it('deux résolutions simultanées partagent la catégorie poubelle sans erreur', async () => {
    const server = fakeServer([], { readers: 2 })

    const [first, second] = await Promise.all([
      resolveTrashCategory(server.api, 'user-race-a'),
      resolveTrashCategory(server.api, 'user-race-b'),
    ])

    expect(server.created).toHaveLength(1)
    expect(first).toBe(server.created[0])
    expect(second).toBe(server.created[0])
  })

  it("lève avec le statut reçu quand la création échoue et qu'aucune poubelle n'existe", async () => {
    const server = fakeServer([], { createStatus: 403 })

    await expect(resolveTrashCategory(server.api, 'user-denied')).rejects.toThrow(/403/)
  })

  it('réutilise la catégorie poubelle déjà présente sans en créer une', async () => {
    const server = fakeServer([{ id: 'existing-trash', name: 'zz-purge' }])

    const id = await resolveTrashCategory(server.api, 'user-existing')

    expect(id).toBe('existing-trash')
    expect(server.attempts.count).toBe(0)
  })
})
