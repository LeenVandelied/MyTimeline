import { expect, test } from '@playwright/test'
import { submitLoginForm } from './support/login-form'

/**
 * #871 — la connexion par formulaire doit attendre que la page soit interactive.
 *
 * REPRODUCTION FORCÉE. Sous `next dev`, les scripts de la page de connexion arrivent
 * tard et l'aide `submitLoginForm` remplit le formulaire (rendu côté serveur, donc déjà
 * visible) avant l'hydratation : les champs sont vidés et aucune connexion ne part.
 * Ici le retard est posé à la main sur les scripts, pour que le défaut se produise à
 * chaque passage, en développement comme en production.
 *
 * AUCUN APPEL AU SERVEUR : la demande de connexion est interceptée et reçoit une réponse
 * simulée (forme de `AuthController.login` : 200 `{ message }`, le jeton ne passe que par le
 * cookie). Le compte est fictif. Le test prouve que la demande PART avec les valeurs saisies,
 * pas l'arrivée sur le tableau de bord (`/api/auth/me` n'est pas simulé, la suite côté client
 * peut échouer sans importance).
 *
 * BUDGET RATE-LIMIT (`src/__tests__/e2e-rate-limit-budget.test.ts`) : ZÉRO register, ZÉRO
 * connexion réelle. Une connexion dont la requête est interceptée par `page.route` puis
 * `fulfill` ne compte pas, à condition que la spec n'ait qu'un test.
 */

/** Retard imposé à chaque script de la page de connexion. */
const SCRIPT_DELAY_MS = 3_000

/** Compte fictif : passe la validation du formulaire (3 et 6 caractères au moins). */
const FAKE_ACCOUNT = { username: 'hydration-user', password: 'hydration-pass' }

test.describe('#871 — connexion avant hydratation', () => {
  test('login form helper waits for the page to be interactive (slow scripts)', async ({
    page,
  }) => {
    test.setTimeout(240_000)

    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, SCRIPT_DELAY_MS))
      await route.continue()
    })

    const loginBodies: unknown[] = []
    await page.route('**/api/auth/login', async (route) => {
      loginBodies.push(route.request().postDataJSON())
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Authentification réussie' }),
      })
    })

    await page.goto('/fr/login', { waitUntil: 'domcontentloaded' })
    await submitLoginForm(page, FAKE_ACCOUNT)

    await expect
      .poll(() => loginBodies, {
        message: 'la requête de connexion doit partir avec les valeurs saisies',
        timeout: 15_000,
      })
      .toEqual([FAKE_ACCOUNT])
  })
})
