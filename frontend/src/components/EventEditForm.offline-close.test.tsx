import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EventEditForm, type EventEditFormValues } from './EventEditForm'

/**
 * #1130 — toute fermeture démonte le formulaire : l'attente de focus armée par un échec hors ligne
 * disparaît avec lui. Le formulaire rouvert ne reprend pas le focus au retour du réseau.
 */

const network = vi.hoisted(() => ({ isOnline: true }))
vi.mock('@/contexts/NetworkStatusContext', () => ({
  useNetworkStatus: () => ({ isOnline: network.isOnline }),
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

type SubmitState = React.ComponentProps<typeof EventEditForm>['submitState']

const props = {
  defaultValues: {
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
  } as EventEditFormValues,
  onSubmit: vi.fn(),
  onCancel: vi.fn(),
  onKeepMine: vi.fn(),
}

describe('EventEditForm — fermeture après échec hors ligne (#1130)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => {
    network.isOnline = true
  })

  // `idle` : état après `conflict.reset()`. `error` : l'hôte garde l'état d'envoi.
  it.each<SubmitState>(['idle', 'error'])(
    'doesNotRefocusSubmitOnNetworkReturnAfterCloseAndReopenWith_%s',
    async (stateAfterClose) => {
      const view = render(<EventEditForm {...props} submitState="conflict" />)
      view.rerender(<EventEditForm {...props} submitState="submitting" />)
      await waitFor(() => expect(screen.getByTestId('event-form')).toHaveFocus())
      network.isOnline = false
      view.rerender(<EventEditForm {...props} submitState="error" />)
      expect(screen.getByTestId('event-form-submit')).toBeDisabled()

      view.unmount()
      const reopened = render(<EventEditForm {...props} submitState={stateAfterClose} />)
      network.isOnline = true
      reopened.rerender(<EventEditForm {...props} submitState={stateAfterClose} />)
      await act(async () => {})

      expect(screen.getByTestId('event-form-submit')).not.toBeDisabled()
      expect(screen.getByTestId('event-form-submit')).not.toHaveFocus()
    },
  )
})
