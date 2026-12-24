'use client'

import { useState, use } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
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
import { useAuth } from '@/hooks/useAuth'
import { rateLimitMessage } from '@/services/retryAfter'
import { createRegisterFormSchema, type RegisterFormValues } from '@/lib/schemas/auth'
import { AuthCornerControls } from '@/components/auth/AuthCornerControls'
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout'
import { AppFooter } from '@/components/ui/footer-app'
import { cn } from '@/lib/utils'
import { WRAPPING_BUTTON } from '@/lib/wrappingButton'
import { useTranslations } from 'next-intl'

export default function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations()
  const router = useRouter()
  const { register, loading } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { locale } = use(params)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(createRegisterFormSchema(t)),
    defaultValues: {
      email: '',
      name: '',
      username: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (data: RegisterFormValues) => {
    setServerError(null)
    try {
      await register(data.name, data.username, data.email, data.password)
      setSuccess(true)
      router.push(`/${locale}/login`)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        // BR-AUT-001 : username déjà pris → message inline sous le champ username.
        form.setError('username', { message: t('common.register.errors.usernameTaken') })
      } else if (axios.isAxiosError(error) && error.response?.status === 429) {
        setServerError(rateLimitMessage(error, t, 'common.register.errors.generic'))
      } else {
        setServerError(t('common.register.errors.generic'))
      }
    }
  }

  return (
    <div className="bg-bg text-ink relative flex flex-1 flex-col">
      {/* `relative` ci-dessus ancre le coin sous la bannière (#656), voir AuthCornerControls. */}
      <AuthCornerControls />

      <AuthSplitLayout>
        <h2 className="mb-4 text-center text-2xl font-bold md:mb-6">{t('register.title')}</h2>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
            data-testid="register-form"
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('register.form.email')}</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      data-testid="register-email"
                      placeholder={t('register.form.emailPlaceholder')}
                      {...field}
                      className="bg-surface-2 border-rule-emphasis"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('register.form.name')}</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      autoComplete="name"
                      data-testid="register-name"
                      placeholder={t('register.form.namePlaceholder')}
                      {...field}
                      className="bg-surface-2 border-rule-emphasis"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('register.form.username')}</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      autoComplete="username"
                      data-testid="register-username"
                      placeholder={t('register.form.usernamePlaceholder')}
                      {...field}
                      className="bg-surface-2 border-rule-emphasis"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('register.form.password')}</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      data-testid="register-password"
                      placeholder={t('register.form.passwordPlaceholder')}
                      {...field}
                      className="bg-surface-2 border-rule-emphasis"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('register.form.confirmPassword')}</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      data-testid="register-confirm-password"
                      placeholder={t('register.form.confirmPasswordPlaceholder')}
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
                data-testid="register-error"
                className="text-danger text-sm font-medium"
              >
                {serverError}
              </p>
            )}

            {success && (
              <p
                role="status"
                data-testid="register-success"
                className="text-success text-sm font-medium"
              >
                {t('common.register.success')}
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
              data-testid="register-submit"
            >
              {loading ? (
                <>
                  <Spinner label={t('common.spinner.loading')} />
                  {t('register.form.submitting')}
                </>
              ) : (
                t('register.form.submit')
              )}
            </Button>
          </form>
        </Form>

        <div className="mt-4 text-center md:mt-6">
          <p className="text-ink-muted">
            {t('register.form.alreadyAccount')}{' '}
            <Link href={`/${locale}/login`} className="text-accent hover:text-accent-hover">
              {t('register.form.loginLink')}
            </Link>
          </p>
        </div>
      </AuthSplitLayout>

      <AppFooter compact />
    </div>
  )
}
