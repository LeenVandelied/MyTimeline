import axios from 'axios'
import { toast } from 'react-hot-toast'
import { refreshToken } from './authService'
import { networkStatusStore } from './networkStatus'
import { API_ERROR_KEYS, translateApiError } from './apiErrorMessages'
import { isSupportedLocale, DEFAULT_LOCALE } from '@/i18n/locales'
import { handlesStatusInline } from './inlineErrorHandling'

/**
 * #76 — Timeout par défaut (15 s). Couvre les requêtes API JSON normales sans
 * requalifier une réponse lente légitime. ⚠ Les uploads multipart (avatar #215)
 * sont EXEMPTÉS (timeout désactivé) via l'intercepteur de requête plus bas —
 * ne pas casser les uploads longs.
 */
const DEFAULT_TIMEOUT_MS = 15_000

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Requêtes dont le corps est un `FormData` (uploads multipart — avatar #75).
 *
 * 1. #76 — Un upload peut légitimement durer longtemps (fichier volumineux,
 *    réseau lent). On neutralise le timeout global pour ne pas requalifier un
 *    upload en cours en « timeout réseau ».
 *
 * 2. #215 — On RETIRE le `Content-Type: application/json` posé au niveau de
 *    l'instance. Ce n'est PAS cosmétique : axios ne se contente pas de laisser
 *    l'en-tête en place, il CHANGE le corps. `transformRequest`
 *    (axios/lib/defaults/index.js) fait, pour un `FormData` :
 *
 *        if (isFormData) return hasJSONContentType
 *          ? JSON.stringify(formDataToJSON(data))   // <- notre cas
 *          : data
 *
 *    Le fichier était donc sérialisé en JSON et JAMAIS envoyé comme fichier ;
 *    le POST partait en `application/json`, et `POST /api/me/avatar`
 *    (`consumes = multipart/form-data`) répondait **415 Unsupported Media Type**.
 *    Sans cet en-tête, axios renvoie le `FormData` tel quel et le navigateur
 *    pose lui-même `multipart/form-data` AVEC la boundary.
 *
 *    ⚠ Ce défaut n'avait rien d'un artefact d'environnement de test : il ne
 *    dépend ni du proxy Next (`rewrites` E2E) ni du cookie JWT — mesuré le
 *    2026-09-07, le même POST rejoué en direct sur le backend rend 415 avec
 *    `Content-Type: application/json` et 200 en multipart, cookie identique.
 *    L'upload d'avatar était cassé en PRODUCTION aussi.
 */
apiClient.interceptors.request.use((config) => {
  const isMultipart = typeof FormData !== 'undefined' && config.data instanceof FormData
  if (isMultipart) {
    config.timeout = 0
    config.headers.delete('Content-Type')
  }
  return config
})

let isRedirecting = false

/**
 * Cible de redirection 401 préfixée par la locale courante
 * (#40 : avant on redirigeait vers `/login` non préfixé, cassé par
 * `localePrefix: 'always'`). On lit le 1er segment du pathname ; à défaut
 * la locale par défaut `fr`.
 */
const loginUrlForCurrentLocale = (): string => {
  const segment = window.location.pathname.split('/')[1]
  const locale = isSupportedLocale(segment) ? segment : DEFAULT_LOCALE
  return `/${locale}/login`
}

const setupPeriodicRefresh = () => {
  setInterval(
    async () => {
      try {
        await refreshToken()
      } catch (error) {
        console.debug('Rafraîchissement périodique silencieux échoué', error)
      }
    },
    6 * 60 * 60 * 1000,
  ) // 6 heures
}

if (typeof window !== 'undefined') {
  setupPeriodicRefresh()
}

/**
 * #53 — Endpoints des formulaires auth : leurs erreurs (400/401/409) sont
 * gérées INLINE par les écrans Login/Register/Reset. On exclut donc ces routes
 * du traitement global (toast + redirect vers /login) — sinon un 401 sur
 * /auth/login déclencherait une redirection vers la page de login elle-même
 * (boucle visuelle) au lieu d'afficher « identifiants invalides » sous le champ.
 *
 * `/auth/me` est la SONDE d'authentification anonyme : `AuthProvider` l'appelle au
 * montage (racine de l'app, cf. app/layout.tsx) pour restaurer la session depuis le
 * cookie (#135). Pour un visiteur NON connecté (aucun cookie), elle renvoie 401 —
 * ce n'est PAS une session expirée mais la réponse normale « pas authentifié », déjà
 * gérée par `AuthContext.fetchUser` (setUser(null)). Sans cette exclusion, ce 401 de
 * sonde déclenchait le toast « Session expirée » + un `window.location.href=/login`
 * différé de 1,5 s : sur une page publique (landing/login/register) le visiteur était
 * rejeté vers /login, et en E2E le timer résiduel, encore en vol après un
 * register->login->dashboard rapide (navigations SPA qui ne l'annulent pas), ramenait
 * l'utilisateur fraîchement connecté sur /login (échec golden-path, 2026-07-11).
 * L'expiration RÉELLE d'une session reste couverte par les endpoints de données
 * authentifiés (produits/événements/...), eux non exclus.
 *
 * `/auth/refresh` : l'échec est absorbé par `refreshToken()`. Un renouvellement
 * simultané dans deux onglets donne un 401 à l'un alors que la session reste valide
 * (ADR-012). Une vraie expiration reste signalée par les endpoints de données.
 * L'exclusion vaut pour tous les statuts de cette route. La bannière réseau reste
 * alimentée par les délais dépassés et les 5xx.
 */
const INLINE_AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/me',
  '/auth/refresh',
]

/**
 * Extrait le pathname d'une URL axios (absolue ou relative à baseURL) afin de
 * matcher la whitelist de façon ANCRÉE (pas en sous-chaîne). `url.includes(endpoint)`
 * était fragile : un futur endpoint partageant une sous-chaîne (ex.
 * `/auth/login-history`) aurait été exclu à tort du handler 401 global, avalant un
 * vrai 401. On compare le pathname par égalité stricte OU suffixe ancré.
 */
const pathnameOf = (url: string): string => {
  try {
    // 2e arg = base : gère les URLs relatives (config.url axios sans baseURL absolu).
    return new URL(url, 'http://x').pathname
  } catch {
    // URL non parsable : on retombe sur la chaîne brute (sans query string).
    return url.split('?')[0]
  }
}

const isInlineAuthRequest = (url?: string): boolean => {
  if (typeof url !== 'string') return false
  const pathname = pathnameOf(url)
  return INLINE_AUTH_ENDPOINTS.some(
    (endpoint) => pathname === endpoint || pathname.endsWith(endpoint),
  )
}

/**
 * #713 — Endpoints NON-auth dont les 400 sont déjà rendus INLINE par leur
 * formulaire. Sans cette liste, un 400 est signalé DEUX FOIS : le toast global
 * ci-dessous ET le message sous le champ — l'utilisateur croit à deux problèmes
 * distincts.
 *
 * POURQUOI UNE LISTE D'OPT-OUT ET PAS LA SUPPRESSION DU TOAST 400 GLOBAL :
 * la majorité des formulaires du dépôt n'ont AUCUNE gestion inline du 400.
 * Retirer le toast global les rendrait muets — l'utilisateur cliquerait
 * « enregistrer » et ne verrait plus rien du tout. Régression silencieuse, bien
 * pire que la redondance qu'on corrige. Le défaut reste donc « toast global »,
 * et une route ne s'en retire qu'en prouvant qu'elle affiche l'erreur elle-même.
 *
 * POURQUOI PAS `INLINE_AUTH_ENDPOINTS` : cette liste-là court-circuite TOUS les
 * statuts (401/403/500 compris), ce qui est voulu pour les écrans Login/Register
 * (un 401 y est un identifiant invalide, pas une session morte). Ici on ne veut
 * neutraliser QUE le 400 : un 401 sur `/me/change-password` signifie une vraie
 * session expirée et DOIT continuer à rediriger vers la page de connexion.
 * D'où un test distinct, appliqué uniquement dans la branche 400.
 *
 * Contrat pour ajouter une route ici : elle DOIT rendre elle-même le détail du
 * 400 (cf. `SecuritySection.tsx` → `form.setError('oldPassword', …)`).
 */
const INLINE_VALIDATION_ENDPOINTS = ['/me/change-password']

const isInlineValidationRequest = (url?: string): boolean => {
  if (typeof url !== 'string') return false
  const pathname = pathnameOf(url)
  return INLINE_VALIDATION_ENDPOINTS.some(
    (endpoint) => pathname === endpoint || pathname.endsWith(endpoint),
  )
}

apiClient.interceptors.response.use(
  (response) => {
    // #76 — toute réponse OK atteste que la connectivité serveur est rétablie :
    // on éteint un éventuel état timeout/5xx résiduel (retour en ligne implicite).
    networkStatusStore.clear()
    return response
  },
  (error) => {
    // #76 — Classification réseau AVANT tout court-circuit : la santé réseau est
    // globale (même sur les endpoints auth gérés inline). Un timeout se reconnaît
    // au seul code `ECONNABORTED` (signal axios fiable d'un dépassement de `timeout`) ;
    // une 5xx à `response.status >= 500`. On n'utilise PAS le message d'erreur
    // (regex trop large : requalifierait des erreurs métier contenant "timeout").
    const isTimeout = error.code === 'ECONNABORTED'
    const status: unknown = error.response?.status
    if (isTimeout) {
      networkStatusStore.reportTimeout()
    } else if (
      typeof status === 'number' &&
      status >= 500 &&
      // #838, décision confirmée par #870 : seul le 500 déclaré traité par la requête est exempté
      // (`inlineHandledStatuses: [500]`, aujourd'hui `PUT /me/preferences` via
      // `persistThemeChoice`, #838). 502, 503 et 504 restent signalés : une passerelle
      // ou un serveur indisponible est un vrai incident à montrer, même sur cette
      // requête. Pour le 500, sans cette exemption `OfflineBanner` affichait « erreur serveur »
      // pour un échec sans conséquence visible (thème local conservé).
      // Coût assumé (arbitrage dev S116) : si cette requête est la SEULE en échec, un
      // serveur malade passe inaperçu. Toute autre requête continue d'alimenter le bus,
      // et l'exemption ne FAIT QUE s'abstenir : elle n'efface pas un état posé par une
      // autre requête. Élargir l'exemption à 502/503/504 est une nouvelle décision.
      !(status === 500 && handlesStatusInline(error.config, 500))
    ) {
      networkStatusStore.reportServerError()
    }
    if (isInlineAuthRequest(error.config?.url)) {
      // Géré inline par le formulaire : on relaie l'erreur sans effet de bord global.
      return Promise.reject(error)
    }
    if (error.response?.status === 400) {
      // #713 — un seul signalement : si le formulaire rend le 400 lui-même, on
      // se tait (sinon toast générique + message sous le champ = doublon).
      if (!isInlineValidationRequest(error.config?.url)) {
        toast.error(translateApiError(API_ERROR_KEYS.validation))
      }
    } else if (error.response?.status === 401) {
      if (!isRedirecting) {
        isRedirecting = true
        toast.error(translateApiError(API_ERROR_KEYS.sessionExpired))
        // #135 — plus de miroir localStorage du user à purger (PII sortie du storage).
        setTimeout(() => {
          window.location.href = loginUrlForCurrentLocale()
          isRedirecting = false
        }, 1500)
      }
    } else if (error.response?.status === 403) {
      // #733 — un 403 N'EST PAS une session expirée : toast « accès refusé »,
      // SANS redirection vers /login et SANS prendre le verrou `isRedirecting`
      // (un 401 qui suit doit toujours pouvoir rediriger).
      //
      // POURQUOI NE PAS DÉCONNECTER. Côté backend, un 403 n'est émis que dans
      // deux cas, et tous deux supposent un utilisateur AUTHENTIFIÉ :
      //  - ownership refusée : `ProductController` / `CategoryController`
      //    (`ResponseEntity.status(FORBIDDEN)`) et `EventController`
      //    (`throw new AccessDeniedException`) ;
      //  - règle `hasAuthority("ROLE_USER")` → `SecurityConfig.accessDeniedHandler`.
      // Un jeton absent/invalide/expiré tombe, lui, dans `authenticationEntryPoint`
      // → 401 (branche ci-dessus). Et le CSRF est désactivé (`csrf.disable()`) :
      // aucun 403 « jeton CSRF périmé » ne peut masquer une session morte.
      // Renvoyer l'utilisateur au login lui ferait perdre son écran pour une
      // ressource qu'il n'a simplement pas le droit de toucher.
      //
      // #761 — UN SEUL SIGNALEMENT. Une requête qui a déclaré rendre le 403 elle-même
      // (`inlineHandledStatuses`, cf. `inlineErrorHandling.ts`) n'a pas de toast :
      // aujourd'hui `ProductDrawer` et `CategoryDrawer` (création/édition), qui
      // affichent `errors.forbidden` dans leur `catch`. Opt-out PAR REQUÊTE et non par
      // URL : un futur appelant de la même route sans gestion inline garde le toast.
      //
      // #766 — même opt-out pour le PATCH d'édition d'événement (`TimelineEditHost` →
      // `EventEditForm`, état `forbidden`) et pour les suppressions/archivages confirmés
      // par `DeleteConfirmDialog` (événement, produit, catégorie), qui affiche
      // `errors.forbidden`. ⚠ Ce dialog ne rend le 403 que si l'`onConfirm` de l'appelant
      // RELANCE l'erreur : un appelant qui l'avale ne doit pas passer l'opt-out.
      //
      // NE PAS logger error.config.headers : contient l'en-tête Authorization
      // (jeton porteur) + cookies → fuite de credentials dans la console / les
      // agrégateurs de logs. On se limite aux métadonnées non sensibles.
      console.error('Erreur 403 - Accès refusé:', {
        url: error.config?.url,
        method: error.config?.method,
        data: error.response?.data,
      })
      if (!handlesStatusInline(error.config, 403)) {
        toast.error(translateApiError(API_ERROR_KEYS.forbidden))
      }
    } else if (error.response?.status === 500) {
      // #833 — même opt-out PAR REQUÊTE que le 403 (#761) : `PUT /me/preferences`
      // (`persistThemeChoice`) déclare traiter le 500 en silence — thème local
      // conservé, échec journalisé. Tout autre appelant garde le toast. #838 — le
      // même opt-out tait aussi le bus réseau ci-dessus (pas de `reportServerError`,
      // donc pas de bannière `OfflineBanner`) ; sans l'option, les deux restent.
      if (!handlesStatusInline(error.config, 500)) {
        toast.error(translateApiError(API_ERROR_KEYS.serverError))
      }
    }
    return Promise.reject(error)
  },
)

export default apiClient
