'use client'

import { Fragment, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useAuth } from './AuthContext'

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000, // 30 s : les données restent fraîches sans refetch
        gcTime: 5 * 60_000, // 5 min en cache après inactivité (v5: gcTime, pas cacheTime)
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  })
}

/**
 * #48 — wrapper client de TanStack Query v5.
 *
 * Le layout root (`frontend/app/layout.tsx`) est un Server Component : on isole
 * ici `QueryClientProvider` (qui exige un contexte React client) plutôt que de
 * basculer tout le layout en `"use client"`.
 *
 * Le `QueryClient` est créé dans l'état du composant : en App Router, un client
 * créé au niveau module pourrait être partagé entre requêtes SSR concurrentes.
 * Il est lié au compte connecté, pour que les données affichées soient celles de
 * ce compte : quitter un compte en crée un nouveau, se connecter le garde.
 * À la déconnexion le sous-arbre n'est pas remonté : tout composant qui lit des
 * données de compte doit être démonté sans utilisateur, ce que fait `AppShell`.
 *
 * v5 STRICT : `gcTime` (ex-`cacheTime` de v4). Defaults conservateurs adaptés à
 * une app authentifiée — refetch silencieux au focus désactivé pour éviter les
 * rafales inutiles, `staleTime` court par défaut, surchargeable par hook.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const accountId = user?.id ?? null
  const [cache, setCache] = useState(() => ({
    accountId,
    client: createQueryClient(),
    subtreeKey: 0,
  }))

  // Ajusté pendant le rendu, et non dans un effet : aucun rendu ne doit montrer
  // le cache d'un autre compte. Un nouveau client plutôt que `clear()`, car une
  // mutation encore en vol écrirait dans le client vidé.
  if (cache.accountId !== accountId) {
    const leavingAccount = cache.accountId !== null
    setCache({
      accountId,
      client: leavingAccount ? createQueryClient() : cache.client,
      // Les observateurs montés gardent leur client : d'un compte à un autre, on
      // remonte le sous-arbre. Pas à la connexion ni à la déconnexion, pour que
      // l'écran garde son état local.
      subtreeKey: leavingAccount && accountId !== null ? cache.subtreeKey + 1 : cache.subtreeKey,
    })
  }

  return (
    <QueryClientProvider client={cache.client}>
      <Fragment key={cache.subtreeKey}>{children}</Fragment>
      {process.env.NODE_ENV === 'development' ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  )
}
