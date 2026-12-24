import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RestoreProductDialog } from './RestoreProductDialog'

/** Restauration refusée par le quota d'événements de la formule (402). */

vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}))

async function restoreRefused(data: unknown) {
  const user = userEvent.setup()
  const onOpenChange = vi.fn()
  render(
    <RestoreProductDialog
      open
      onOpenChange={onOpenChange}
      productName="Vélo"
      onConfirm={() => Promise.reject({ response: { status: 402, data } })}
    />,
  )
  await user.click(screen.getByTestId('product-restore-confirm-button'))
  const error = await screen.findByTestId('product-restore-error')
  return { error, onOpenChange }
}

describe('RestoreProductDialog : quota de la formule', () => {
  it('402 event_quota_exceeded : message de limite, fenêtre laissée ouverte', async () => {
    const { error, onOpenChange } = await restoreRefused({
      status: 402,
      error: 'event_quota_exceeded',
      message: 'event quota reached for your plan',
    })

    expect(error).toHaveAttribute('data-kind', 'quota')
    expect(error).toHaveTextContent('products.restoreDialog.errors.quota')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('402 sans ce code : message générique', async () => {
    const { error } = await restoreRefused({})

    expect(error).toHaveAttribute('data-kind', 'generic')
    expect(error).toHaveTextContent('products.restoreDialog.errors.generic')
  })
})
