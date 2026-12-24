import '../../src/styles/globals.css'
import '../../src/styles/landing.css'
import '../../src/styles/animations.css'
import React, { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { loadMessages } from '../../i18n'
import { fontVariables, fontUiStyle } from '../fonts'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthProvider } from '@/contexts/AuthContext'
import { QueryProvider } from '@/contexts/QueryProvider'
import { NetworkStatusProvider } from '@/contexts/NetworkStatusContext'
import { OfflineBanner } from '@/components/shared/OfflineBanner'
import { ApiErrorTranslatorBridge } from '@/services/ApiErrorTranslatorBridge'
import { AppToaster } from '@/components/ui/toaster'
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, isSupportedLocale } from '@/i18n/locales'
import { DENSITY_INIT_SCRIPT } from '@/lib/density'

/**
 * #413 — CE layout porte le `<html>` / `<body>` de l'application.
 *
 * Il a été DESCENDU depuis `app/layout.tsx` parce qu'il est le premier layout
 * de la branche à connaître `locale` : c'est la seule position d'où
 * `<html lang>` peut refléter la locale de la route DANS LE HTML SERVI (avant
 * hydratation), ce qu'exige WCAG 3.1.1. Ne pas le remonter.
 *
 * `generateStaticParams()` ci-dessous garde les 4 locales en rendu STATIQUE :
 * la locale vient des params de route, jamais d'une API dynamique (`headers()`,
 * `cookies()`) qui ferait basculer toute l'app en rendu dynamique.
 */
export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const locale = (await params).locale || DEFAULT_LOCALE

  if (!isSupportedLocale(locale)) {
    notFound()
  }

  // #885 (Next 16) — SANS cet appel, toute la branche `[locale]` sort du
  // prérendu statique : le `NextIntlClientProvider` serveur lit `formats`,
  // `now` et `timeZone` via `getConfig()` SANS locale, donc `i18n.ts` attend
  // `requestLocale`, qui retombe sur `headers()` (rendu dynamique). Mesuré à la
  // montée : les 13 routes `/[locale]/*` passaient de ● (SSG, 52 pages) à ƒ.
  // `next/root-params` (voie recommandée par next-intl 4.14) ne s'applique pas :
  // `[locale]` n'est PAS un paramètre racine ici, le layout racine étant
  // `app/layout.tsx` (cf. #413). `setRequestLocale` reste le mécanisme
  // documenté pour ce cas. Filet : la table des routes de `next build`.
  setRequestLocale(locale)

  const messages = await loadMessages(locale)

  return (
    <html
      lang={locale}
      // next-themes pose la classe de thème sur <html> côté client : l'écart
      // avec le HTML serveur est attendu, pas un bug d'hydratation.
      suppressHydrationWarning
      className={fontVariables}
      // `--font-ui` est une DÉRIVÉE d'`--font-display`, pas une famille de plus.
      // Elle vient de `app/fonts.ts` et non d'un littéral écrit ici : `.storybook/preview.ts`
      // pose la MÊME sur le `<html>` du preview, et la copie manuelle qui existait des deux
      // côtés pouvait diverger en silence (revue S77). Source unique = pas de dérive possible.
      style={fontUiStyle}
    >
      <body>
        {/*
          #898 — densité persistée appliquée AVANT la première peinture et l'hydratation,
          sur TOUTES les pages (avant : seule la section Préférences, via `useDensity`).
          Premier enfant de <body>, script inline bloquant : il s'exécute avant que le
          reste du corps soit analysé, donc aucune peinture en densité normale. Rendu par
          ce layout SERVEUR : présent dans le HTML servi, jamais créé côté client (un
          <script> rendu par React au client ne s'exécute pas). L'attribut qu'il pose sur
          <html> est couvert par `suppressHydrationWarning` ci-dessus. Pas de nonce : le
          frontend ne sert aucune CSP (vérifié #898), même cas que le script next-themes.
        */}
        <script dangerouslySetInnerHTML={{ __html: DENSITY_INIT_SCRIPT }} />
        {/*
          Ordre des providers (imposé) : Theme (S6 #45) > Auth (S7 #40)
          > Query (S7 #48, inséré entre AuthProvider et {children}).
          #48 : envelopper {children} d'un <QueryClientProvider> ici, sous
          <AuthProvider>, sans déplacer Theme ni Auth.
          QueryProvider lit useAuth() : il doit donc rester sous AuthProvider.
        */}
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthProvider>
            <QueryProvider>
              <NextIntlClientProvider locale={locale} messages={messages}>
                {/* #76 : bus réseau + bannière SOUS le provider i18n
                    (`OfflineBanner` appelle useTranslations('network'), qui
                    exige NextIntlClientProvider — sinon throw au prerender SSG,
                    cf. PIT-S26-001). QueryProvider reste ancêtre →
                    useQueryClient du bus résout. */}
                {/* #713 : pont i18n de la couche transport. Rend `null` ; doit
                    rester SOUS le provider i18n (il appelle useTranslations) et
                    AVANT les sous-arbres qui déclenchent des requêtes, pour que
                    l'intercepteur axios dispose du traducteur dès le 1er échec. */}
                <ApiErrorTranslatorBridge />
                <NetworkStatusProvider>
                  <OfflineBanner />
                  {children}
                </NetworkStatusProvider>
              </NextIntlClientProvider>
            </QueryProvider>
          </AuthProvider>
        </ThemeProvider>
        {/* #621 — hôte UNIQUE des toasts : moteur react-hot-toast, rendu DS `ui/toast`. */}
        <AppToaster />
      </body>
    </html>
  )
}
