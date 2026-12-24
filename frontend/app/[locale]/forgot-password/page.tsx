'use client'

import { useState, use } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import axios from 'axios'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { forgotPassword } from '@/services/authService'
import { rateLimitMessage } from '@/services/retryAfter'
import { createForgotPasswordSchema, type ForgotPasswordData } from '@/lib/schemas/auth'
import { AuthCornerControls } from '@/components/auth/AuthCornerControls'
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout'
import { AppFooter } from '@/components/ui/footer-app'
import { cn } from '@/lib/utils'
import { WRAPPING_BUTTON } from '@/lib/wrappingButton'
import { useTranslations } from 'next-intl'

export default function ForgotPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const { locale } = use(params)

  const form = useForm<ForgotPasswordData>({
    resolver: zodResolver(createForgotPasswordSchema(t)),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data: ForgotPasswordData) => {
    setLoading(true)
    setServerError(null)
    try {
      // #142 : la locale de la route choisit la langue de l'email de réinitialisation.
      await forgotPassword(data.email, locale)
      // BR-AUT-012 : message neutre quel que soit le retour (anti-fuite).
      setSubmitted(true)
    } catch (error) {
      setServerError(
        axios.isAxiosError(error) && error.response?.status === 429
          ? rateLimitMessage(error, t, 'common.forgotPassword.errors.generic')
          : t('common.forgotPassword.errors.generic'),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-bg text-ink relative flex flex-1 flex-col">
      {/* `relative` ci-dessus ancre le coin sous la bannière (#656), voir AuthCornerControls. */}
      <AuthCornerControls />

      <AuthSplitLayout>
        {/* `-mx-1` : à 320 px, « Contraseña » (241 px) tient sans être coupé au texte normal. */}
        <h2 className="mb-2 text-center text-2xl font-bold max-md:-mx-1">
          {t('common.forgotPassword.title')}
        </h2>
        <p className="text-ink-muted mb-6 text-center text-sm">
          {t('common.forgotPassword.description')}
        </p>

        {submitted ? (
          <p
            role="status"
            data-testid="forgot-neutral"
            className="text-success text-center text-sm font-medium"
          >
            {t('common.forgotPassword.neutralMessage')}
          </p>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
              noValidate
              data-testid="forgot-form"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.forgotPassword.email')}</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        data-testid="forgot-email"
                        placeholder={t('common.forgotPassword.emailPlaceholder')}
                        {...field}
                        className="bg-surface-2 border-rule-emphasis"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {serverError && (
                <p
                  role="alert"
                  data-testid="forgot-error"
                  className="text-danger text-sm font-medium"
                >
                  {serverError}
                </p>
              )}

              <Button
                type="submit"
                className={cn(
                  'bg-accent text-accent-ink hover:bg-accent-hover w-full',
                  WRAPPING_BUTTON,
                )}
                disabled={loading}
                aria-busy={loading}
                data-testid="forgot-submit"
              >
                {loading ? (
                  <>
                    <Spinner label={t('common.spinner.loading')} />
                    {t('common.forgotPassword.loading')}
                  </>
                ) : (
                  t('common.forgotPassword.submit')
                )}
              </Button>
            </form>
          </Form>
        )}

        <div className="mt-6 text-center">
          <p className="text-ink-muted">
            <Link href={`/${locale}/login`} className="text-accent hover:text-accent-hover">
              &larr; {t('common.forgotPassword.backToLogin')}
            </Link>
          </p>
        </div>
      </AuthSplitLayout>

      <AppFooter compact />
    </div>
  )
}
