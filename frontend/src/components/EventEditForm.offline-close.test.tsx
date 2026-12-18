import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EventEditForm, type EventEditFormValues } from './EventEditForm'

/**
 * #1130 — la fermeture du formulaire annule l'attente de focus armée par un échec hors ligne :
 * au retour du réseau après réouverture, « Enregistrer » ne prend pas le focus.
 */

const network = vi.hoisted(() => ({ isOnline: true }))
vi.mock('@/contexts/NetworkStatusContext', () => ({
  useNetworkStatus: () => ({
    isOnline: network.isOnline,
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

vi.mock('@/components/ui/popoverPicker', () => ({
  PopoverPicker: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/hooks/useRecurrencePreview', () => ({
  useRecurrencePreview: vi.fn(() => ({ data: undefined })),
}))

const defaults: EventEditFormValues = {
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

describe('EventEditForm — fermeture après échec hors ligne (#1130)', () => {
  afterEach(() => {
    network.isOnline = true
  })

  it('doesNotRefocusSubmitOnNetworkReturnAfterCloseAndReopen', async () => {
    type SubmitState = React.ComponentProps<typeof EventEditForm>['submitState']
    const props = {
      defaultValues: defaults,
      onSubmit: vi.fn().mockResolvedValue(undefined),
      onCancel: vi.fn(),
      onKeepMine: vi.fn(),
    }
    const view = render(<EventEditForm {...props} submitState="conflict" />)
    const rerenderWith = (submitState: SubmitState) =>
      view.rerender(<EventEditForm {...props} submitState={submitState} />)
    rerenderWith('submitting')
    await waitFor(() => expect(screen.getByTestId('event-form')).toHaveFocus())
    network.isOnline = false
    rerenderWith('error')
    expect(screen.getByTestId('event-form-submit')).toBeDisabled()

    // Fermeture (le clic ne déplace pas le focus, qui reste « perdu » sur le formulaire), puis réouverture (l'état d'envoi reste `error`).
    fireEvent.click(screen.getByText('common.buttons.cancel'))
    expect(props.onCancel).toHaveBeenCalledTimes(1)
    rerenderWith('error')

    network.isOnline = true
    rerenderWith('error')

    expect(screen.getByTestId('event-form-submit')).not.toBeDisabled()
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(screen.getByTestId('event-form-submit')).not.toHaveFocus()
  })
})
