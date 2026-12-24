import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EventEditForm, type EventEditFormValues } from './EventEditForm'

/** `submitState="quota"` : la limite de la formule est dite dans le formulaire. */

vi.mock('@/contexts/NetworkStatusContext', () => ({
  useNetworkStatus: () => ({
    isOnline: true,
    isTimeout: false,
    isServerError: false,
    isRetrying: false,
    retry: () => {},
  }),
}))
vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
  useLocale: () => 'fr',
}))
vi.mock('@/hooks/useRecurrencePreview', () => ({
  useRecurrencePreview: () => ({ data: undefined }),
}))

const baseDefaults: EventEditFormValues = {
  title: 'Mon événement',
  type: 'duration',
  durationValue: 3,
  durationUnit: 'days',
  isRecurring: false,
  recurrenceUnit: undefined,
  recurrenceEndDate: null,
  startDate: '2026-05-01',
  endDate: '2026-05-04',
  color: '#3B82F6',
  archived: false,
}

const props = {
  defaultValues: baseDefaults,
  onSubmit: vi.fn().mockResolvedValue(undefined),
  onCancel: vi.fn(),
  onKeepMine: vi.fn(),
}

describe('EventEditForm : quota de la formule', () => {
  it('quota : message de limite dans le formulaire', () => {
    render(<EventEditForm {...props} submitState="quota" />)

    const error = screen.getByTestId('event-form-error')
    expect(error).toHaveAttribute('data-reason', 'quota')
    expect(error).toHaveTextContent('validation.event.quota')
    expect(error).toHaveAttribute('role', 'alert')
  })

  it('quota après « garder mes modifications » : le focus revient sur Enregistrer', async () => {
    const view = render(<EventEditForm {...props} submitState="conflict" />)
    view.rerender(<EventEditForm {...props} submitState="submitting" />)
    await waitFor(() => expect(screen.getByTestId('event-form')).toHaveFocus())

    view.rerender(<EventEditForm {...props} submitState="quota" />)

    expect(screen.getByTestId('event-form-submit')).not.toBeDisabled()
    await waitFor(() => expect(screen.getByTestId('event-form-submit')).toHaveFocus())
  })
})
