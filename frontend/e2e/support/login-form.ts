import { expect, type Page } from '@playwright/test'
import type { E2eIdentity } from './auth'

/** Première navigation après une modification : `next dev` recompile (10-20 s). */
const FIRST_NAV_BUDGET = 60_000

type Credentials = Pick<E2eIdentity, 'username' | 'password'>

/** Remplit le formulaire de connexion et le soumet, sans attendre le tableau de bord. */
export async function submitLoginForm(page: Page, identity: Credentials): Promise<void> {
  await expect(page.getByTestId('login-form')).toBeVisible({ timeout: FIRST_NAV_BUDGET })
  // Le formulaire est rendu côté serveur donc visible avant l'hydratation : remplir à ce moment
  // vide les champs et aucune connexion ne part. `login-submit` reste `disabled={loading}`
  // jusqu'à l'hydratation et la fin de `loadUser` : actif, la page réagit.
  // Un seul `login-submit` dans l'aide : le garde-fou de budget compte une émission par référence.
  const submit = page.getByTestId('login-submit')
  await expect(submit).toBeEnabled({ timeout: FIRST_NAV_BUDGET })
  await page.getByTestId('login-username').fill(identity.username)
  await page.getByTestId('login-password').fill(identity.password)
  await submit.click()
}

/** Connexion par le FORMULAIRE : c'est elle, et elle seule, qui arbitre (S111). */
export async function loginViaForm(page: Page, identity: Credentials): Promise<void> {
  await submitLoginForm(page, identity)
  await expect(page.getByTestId('dashboard')).toBeVisible({ timeout: FIRST_NAV_BUDGET })
}
