import { expect, test } from '@playwright/test'
import { registerOnly } from './support/auth'
import { loginViaForm } from './support/login-form'

/**
 * #871 — la connexion par formulaire doit attendre que la page soit interactive.
 *
 * REPRODUCTION FORCÉE. Sous `next dev`, les scripts de la page de connexion arrivent
 * tard et l'aide `loginViaForm` remplit le formulaire (rendu côté serveur, donc déjà
 * visible) avant l'hydratation : les champs sont vidés et aucune connexion ne part.
 * Ici le retard est posé à la main sur les scripts, pour que le défaut se produise à
 * chaque passage, en développement comme en production.
 *
 * BUDGET RATE-LIMIT (`src/__tests__/e2e-rate-limit-budget.test.ts`) : un register
 * (`registerOnly`) et une connexion par formulaire (`loginViaForm`, appelée UNE fois).
 */

/** Retard imposé à chaque script de la page de connexion. */
const SCRIPT_DELAY_MS = 3_000

test.describe('#871 — connexion avant hydratation', () => {
  test('login form helper waits for the page to be interactive (slow scripts)', async ({
    page,
  }) => {
    test.setTimeout(240_000)

    const identity = await registerOnly(page, 'hy')

    // Le retard ne vise que la page de connexion : posé après l'inscription.
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, SCRIPT_DELAY_MS))
      await route.continue()
    })

    const loginRequests: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/auth/login') {
        loginRequests.push(request.url())
      }
    })

    await page.goto('/fr/login', { waitUntil: 'domcontentloaded' })
    await loginViaForm(page, identity)

    expect(loginRequests, 'la requête de connexion doit partir une fois').toHaveLength(1)
    await expect(page.getByTestId('dashboard')).toBeVisible()
  })
})
