'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'
import { Controller, useForm, useWatch, ControllerRenderProps } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Archive, Trash2 } from 'lucide-react'

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form'
import { Input } from './ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Checkbox } from './ui/checkbox'
import { Switch } from './ui/switch'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'
import { TOUCH_TARGET_BUTTON, TOUCH_TARGET_HITBOX } from '@/lib/touchTarget'
import { Card, CardContent } from './ui/card'
import { Spinner } from './ui/spinner'
import { PaletteColorPicker } from './ui/palette-color-picker'
import { DeleteConfirmDialog } from './shared/DeleteConfirmDialog'
import { ConflictDialog, type ConflictDialogProps } from './shared/ConflictDialog'
import { ArchiveConfirmDialog } from './events/ArchiveConfirmDialog'
import { EventPreviewTimeline } from './events/EventPreviewTimeline'
import type { PreviewEventType } from './events/previewTimeline'
import { useNetworkStatus } from '@/contexts/NetworkStatusContext'
import { useRecurrencePreview } from '@/hooks/useRecurrencePreview'
import {
  createEventEditSchema,
  HEX_COLOR_REGEX,
  type Event,
  type EventEditFormInput,
  type EventEditFormValues,
} from '@/types/event'

export type { EventEditFormValues } from '@/types/event'

/**
 * #66 — Formulaire d'événement (création/édition), desktop + mobile portrait/paysage.
 *
 * Schéma Zod : source de vérité UNIQUE `types/event.ts` (`createEventEditSchema(t)`).
 * L'ancien doublon `eventEditSchema` local a été supprimé (#150).
 *
 * BR couvertes (validations inline, avant soumission) :
 *   - BR-EVE-002 : `endDate >= startDate` (`endErr`).
 *   - BR-EVE-003 : titre requis, 1..100 (`titleErr`).
 *   - BR-EVE-006 : `recurrenceUnit` requis si `isRecurring=true` (`seriesErr`).
 *   - BR-EVE-009 : `color` hex valide, modèle 1-couleur `backgroundColor` seul
 *     (design v3 #44 — plus de border/text). `text-white` hardcodé remplacé par
 *     un ink de contraste calculé (AA sur couleurs claires `--evt-*`).
 *
 * `submitState` (piloté par le parent, ex. mutation TanStack) à 6 états :
 *   idle | submitting (spinner + bouton désactivé) | error (message inline) |
 *   forbidden (#766 — 403, cause explicite inline) | quota (402, limite d'événements
 *   actifs de la formule, inline) | conflict (409 optimistic locking). Depuis #77, l'état `conflict` ouvre le
 *   `ConflictDialog` partagé (Dialog DS Radix : role=dialog, focus-trap, Échap) au
 *   lieu d'un bloc inline. Le conteneur du dialog préserve
 *   `data-testid="event-form-conflict"` (tests existants #66). Le contrat 409 #200
 *   étant un corps plat sans serverVersion/yourVersion, seule l'action « recharger »
 *   est proposée (la modale comparative reste un follow-up backend, RECOMMAND_FOLLOWUP).
 *
 * Preview live : recalcul debounce 150 ms (perf, cohérent `--dur-base:200ms`).
 * #315 — le rendu de cet aperçu est délégué à `EventPreviewTimeline` (mini-frise
 * du handoff §6 : règle + TODAY + occurrence fantôme + légende). Ce composant ne
 * lui passe QUE des valeurs débouncées — y brancher les `watch()` bruts
 * recalculerait la géométrie de la frise à chaque frappe.
 *
 * Responsive : le formulaire est rendu dans le drawer/bottom-sheet du parent
 * (`NewEventDrawer`/`TimelineEditHost`, pattern `ProductDrawer.tsx:240-244`).
 * Aucun breakpoint custom : `sm:` (640px) unique — bottom-sheet < 640px (portrait
 * ET paysage), drawer >= 640px.
 *
 * #766 — `forbidden` : c'est cet état qui permet au PATCH d'édition de passer
 * `HANDLES_FORBIDDEN_INLINE` ; le supprimer (ou le replier sur `error`) rendrait le
 * formulaire muet sur un refus d'accès.
 */
export type EventSubmitState = 'idle' | 'submitting' | 'error' | 'forbidden' | 'quota' | 'conflict'

/**
 * #300 — Mode du formulaire. Le composant reste mode-agnostique sur la mécanique
 * (piloté par `defaultValues` + `onSubmit`) ; `mode` ne gouverne QUE les champs dont
 * l'existence dépend du contrat backend (asymétrie create/update, BR-EVE-013/014) :
 *
 *   - `archived`  : PATCH-only (BR-EVE-013 — un event ne peut pas naître archivé,
 *                   le champ est ABSENT d'`EventCreationRequest`).
 *   - `endDate`   : CALCULÉE backend à la création (BR-EVE-003, `Utils.calculateEndDate`).
 *                   L'afficher au create laisserait croire qu'elle est modifiable alors
 *                   qu'elle serait ignorée.
 *   - `recurrenceEndDate` : hors DTO create (BR-EVE-012).
 *
 * Défaut `'edit'` → le consommateur existant (`TimelineEditHost`) est inchangé,
 * aucun champ ne disparaît de l'édition.
 */
export type EventFormMode = 'create' | 'edit'

type ColorField = ControllerRenderProps<EventEditFormValues, 'color'>

interface EventEditFormProps {
  defaultValues: EventEditFormValues
  onSubmit: (data: EventEditFormValues) => Promise<void>
  onCancel: () => void
  /** #300 — `'create'` masque les champs PATCH-only. Défaut `'edit'` (non-cassant). */
  mode?: EventFormMode
  /** État de soumission (idle/submitting/error/forbidden/quota/conflict). Défaut `idle`. */
  submitState?: EventSubmitState
  /**
   * Rechargement (état `conflict`) : recharge/invalide l'événement à jour.
   * Déclenché par le bouton « recharger » du `ConflictDialog` partagé (#77).
   */
  onReload?: () => void
  /**
   * Fermeture du `ConflictDialog` sans recharger (bouton annuler / Échap /
   * overlay). Le parent DOIT réinitialiser `submitState` à `idle` pour que le
   * dialog puisse se refermer (l'ouverture est dérivée de `submitState`). Défaut
   * no-op → si omis, le dialog reste ouvert tant que le parent n'a pas changé
   * l'état (RECOMMAND : toujours fournir ce callback). */
  onConflictDismiss?: () => void
  /**
   * #231 — Modale comparative : état serveur GAGNANT (corps 409 enrichi) + valeurs
   * locales soumises. Fournis ensemble → le `ConflictDialog` bascule en mode comparatif
   * (diff champ par champ + « garder mes modifications » / « prendre la version serveur »).
   * Absents → mode legacy (bouton « recharger »).
   */
  conflictServerEvent?: Event
  conflictLocalValues?: EventEditFormValues
  /** #231 — « Garder mes modifications » : re-soumet les valeurs locales. */
  onKeepMine?: () => void
  /** #231 — « Prendre la version serveur » : abandonne le local + rafraîchit. */
  onTakeServer?: () => void
  /**
   * #310 - Plafond de re-soumissions keep-mine atteint (409 repetes) : le dialog affiche
   * un message explicite et desactive definitivement « garder mes modifications ».
   */
  keepMineExhausted?: boolean
  /** Mode édition : supprime l'événement (ouvre le dialog de confirmation). */
  onDelete?: () => Promise<void>
  /** Récurrence de l'événement édité → warning suppression « seul cet événement ». */
  isRecurring?: boolean
  /**
   * #79 — APERÇU RÉDUIT (opt-in, défaut `false`). Retire du rendu les champs
   * SECONDAIRES (récurrence, couleur + aperçu) quand la hauteur visible ne suffit
   * plus — typiquement clavier virtuel ouvert dans une bottom sheet. Aucun effet
   * métier : les valeurs restent dans l'état RHF et sont soumises telles quelles.
   */
  compact?: boolean
  /**
   * #79 — PIED D'ACTIONS DÉPORTÉ (opt-in, défaut `undefined` → rendu en flux, donc
   * desktop strictement inchangé). Nœud DOM dans lequel la rangée
   * annuler/supprimer/soumettre est rendue via `createPortal`, afin qu'un parent
   * (bottom sheet) la place HORS de sa zone de défilement et la garde visible
   * au-dessus du clavier.
   *
   * ⚠ POURQUOI UN NŒUD ET PAS UN `RefObject` : lu pendant le rendu, `ref.current`
   * vaut `null` au premier passage et sa mutation ne re-rend RIEN — la rangée
   * resterait à jamais en flux. Le parent doit donc porter le nœud dans un `state`
   * (ref callback), ce qui déclenche le re-rendu qui monte le portail.
   *
   * ⚠ Le nœud DOIT appartenir au panneau du parent : hors de lui, `useFocusTrap`
   * (qui interroge le conteneur) exclurait les boutons du piège à focus.
   */
  footerPortalNode?: HTMLElement | null
  /**
   * #326 — APERÇU DÉPORTÉ (opt-in, défaut `undefined` → rendu en flux ; cf.
   * PAT-S44-001 « le mode historique reste le défaut »). Nœud DOM dans lequel le bloc
   * d'aperçu live est rendu via `createPortal`, afin qu'un parent le place HORS de sa
   * zone de défilement et le garde épinglé en haut pendant que le formulaire défile
   * (handoff §6).
   *
   * #495 — CONSOMMATEURS (l'inventaire, pas une liste de surfaces « inchangées ») :
   *   - `NewEventDrawer` (création) — épinglé >= lg, en flux dans la bottom sheet ;
   *   - `TimelineEditHost` (édition) — épinglé >= sm, en flux sous 640px.
   * Seuls ces deux points de montage existent (`EventContent`, chemin calendrier
   * historique qui ne passait PAS la prop, supprimé #634 : mort depuis la
   * suppression d'`EventBar`/`Lane`).
   * ⚠ `EventDrawer` et `ConflictDialog` ne sont PAS des consommateurs : ni l'un ni
   * l'autre ne monte ce formulaire (le premier est un panneau de DÉTAIL en lecture
   * seule qui délègue l'édition via `onEdit` ; le second est rendu PAR ce formulaire).
   * Ils n'ont donc aucun aperçu à épingler — l'inventaire à 3 surfaces des issues
   * #326/#495 était erroné.
   *
   * ⚠ MÊME CONTRAT QUE `footerPortalNode` : un NŒUD, pas un `RefObject` (lu pendant
   * le rendu, `ref.current` vaut `null` au premier passage et sa mutation ne re-rend
   * RIEN), et il DOIT appartenir au panneau du parent (sinon `useFocusTrap` l'ignore).
   *
   * ⚠ L'aperçu reste gouverné par `compact` : en aperçu réduit il n'est rendu NULLE
   * PART, ni en flux ni dans le portail — le nœud hôte reste alors vide. Chaque
   * appelant DOIT donc le masquer à vide (`.mt-drawer__preview:empty{display:none}`
   * côté DS pour `NewEventDrawer`, `empty:hidden` côté Tailwind pour
   * `TimelineEditHost`), sinon son padding/sa marge laisse un liseré orphelin.
   */
  previewPortalNode?: HTMLElement | null
}

/**
 * #300 — Pont enum récurrence (MAJUSCULE, `recurrenceUnit`) → clés i18n des unités
 * (minuscule, `products.add.event.units.*`). Les deux vocabulaires sont distincts par
 * contrat (cf. `types/event.ts`) : ne pas les confondre avec `durationUnit`.
 */
const RECURRENCE_UNIT_KEY = { WEEK: 'weeks', MONTH: 'months', YEAR: 'years' } as const

/** Valeur debouncée (perf preview live, BR-EVE-017 — 150 ms). */
function useDebounced<T>(value: T, delay = 150): T {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export const EventEditForm: React.FC<EventEditFormProps> = ({
  defaultValues,
  onSubmit,
  onCancel,
  mode = 'edit',
  submitState = 'idle',
  onReload,
  onConflictDismiss,
  conflictServerEvent,
  conflictLocalValues,
  onKeepMine,
  onTakeServer,
  keepMineExhausted = false,
  onDelete,
  isRecurring: eventIsRecurring = false,
  compact = false,
  footerPortalNode,
  previewPortalNode,
}) => {
  const t = useTranslations('products.add.event.form')
  const tUnits = useTranslations('products.add.event.units')
  const tTypes = useTranslations('products.add.event.types')
  const tDetails = useTranslations('products.details')
  const tCommon = useTranslations('common')
  const tErr = useTranslations('validation.event')
  const tNet = useTranslations('network')
  // #76 — hors ligne : on désactive les actions mutantes (submit/suppression)
  // pour éviter une soumission « dans le vide ». La bannière réseau explique le pourquoi.
  const { isOnline } = useNetworkStatus()

  const form = useForm<EventEditFormInput, unknown, EventEditFormValues>({
    resolver: zodResolver(createEventEditSchema((key) => tErr(key))),
    defaultValues,
    mode: 'onTouched', // validations inline dès qu'un champ est touché (sans submit).
  })

  /**
   * #79 — Identifiant du `<form>`, propagé aux boutons via l'attribut HTML `form`.
   * Quand la rangée d'actions est PORTALISÉE, son bouton `type="submit"` n'est plus
   * un DESCENDANT du `<form>` : sans propriétaire de formulaire explicite, le clic
   * ne déclencherait AUCUNE soumission native (donc aucun `onSubmit` React).
   * `useId` plutôt qu'une constante : deux formulaires montés simultanément
   * (édition + création) ne doivent pas se disputer le même id.
   */
  const formId = React.useId()

  const [deleteOpen, setDeleteOpen] = React.useState(false)
  // #230 — confirmation d'ARCHIVAGE : ouverte par le toggle, jamais par le submit.
  const [archiveConfirmOpen, setArchiveConfirmOpen] = React.useState(false)

  const submitting = submitState === 'submitting'
  const isEdit = Boolean(onDelete)

  /**
   * #836 — Retour du focus à la fermeture du `ConflictDialog`. Le 409 répond à une
   * soumission : « Enregistrer » était DÉSACTIVÉ (`submitting`) à l'ouverture du
   * dialogue, Chromium avait donc rendu le focus à `body` et `DialogContent` n'a rien
   * capturé (mesuré, `e2e/sprint-113-focus-return.spec.ts`). On le rend au bouton qui a
   * déclenché la soumission, s'il est de nouveau actionnable.
   *
   * REPLI (review S113) : « garder mes modifications » passe `submitState` à `submitting`,
   * ce qui FERME le dialogue (`open` dérivé de `'conflict'`) alors qu'« Enregistrer » est
   * encore désactivé. Le défaut Radix viserait un `Dialog.Trigger` absent → `body`, et le
   * message d'erreur éventuel (403/5xx) arriverait hors de portée du clavier. Le focus va
   * donc au `<form>` (`tabIndex={-1}`), qui reste dans le panneau hôte.
   *
   * #860 — « Enregistrer » reprend ensuite le focus, mais seulement après un ÉCHEC du renvoi
   * (`forbidden`, `quota` ou `error`) : il redevient actionnable, et la personne n'a pas déplacé le
   * focus ailleurs (seuls `<form>` et `body` sont « perdus »). Toute autre sortie de l'envoi
   * (`idle`, succès) baisse le drapeau sans toucher au focus.
   */
  const submitButtonRef = React.useRef<HTMLButtonElement>(null)
  const formRef = React.useRef<HTMLFormElement>(null)
  const refocusSubmitPending = React.useRef(false)
  const handleConflictCloseAutoFocus: NonNullable<ConflictDialogProps['onCloseAutoFocus']> = (
    event,
  ) => {
    const submit = submitButtonRef.current
    const target = submit?.isConnected && !submit.disabled ? submit : formRef.current
    if (!target?.isConnected) return
    event.preventDefault()
    target.focus({ preventScroll: true })
    // Replié sur le formulaire : « Enregistrer » reprendra le focus dès qu'il sera actionnable.
    if (target === formRef.current) refocusSubmitPending.current = true
  }
  React.useEffect(() => {
    if (!refocusSubmitPending.current || submitState === 'submitting' || submitState === 'conflict')
      return
    if (submitState !== 'forbidden' && submitState !== 'quota' && submitState !== 'error') {
      refocusSubmitPending.current = false
      return
    }
    // #1130 — hors ligne « Enregistrer » est désactivé : le drapeau reste armé jusqu'au retour du réseau.
    if (!isOnline) return
    refocusSubmitPending.current = false
    const submit = submitButtonRef.current
    const active = document.activeElement
    if (!submit?.isConnected || submit.disabled) return
    if (active !== formRef.current && active !== document.body) return
    submit.focus({ preventScroll: true })
  }, [submitState, isOnline])
  // #300 — champs gouvernés par l'asymétrie du contrat create/update (cf. `EventFormMode`).
  const isCreate = mode === 'create'

  /**
   * #230 (BR-EVE-011 / BR-EVE-013) — VERROU D'ÉDITION d'un événement archivé.
   *
   * Un archivé n'est plus un event « actif » : le formulaire passe en lecture seule,
   * SEUL le toggle d'archivage (donc le DÉSARCHIVAGE) reste actionnable, avec le
   * submit qui le porte. Inapplicable au create (`archived` est PATCH-only,
   * BR-EVE-013 — le champ n'existe même pas).
   *
   * ⚠ POURQUOI PAS l'option `disabled` de RHF (`useForm({disabled})` /
   * `register(..., {disabled})`) : elle met la valeur du champ à `undefined` dans
   * l'état du formulaire. Le PATCH partirait alors avec des dates vidées → la garde
   * backend `endDate >= startDate` (BR-EVE-016, 400/422) tomberait sur un état
   * fusionné incohérent, et BR-EVE-006 (`recurrenceUnit` requis si `isRecurring`)
   * deviendrait insatisfiable sans message visible. On pose donc `disabled` sur le
   * NŒUD DOM uniquement (après le spread `{...field}`, qui ne le porte pas) : les
   * valeurs restent intactes dans l'état RHF et le payload part complet.
   */
  const archivedWatch = useWatch({ control: form.control, name: 'archived' })
  const locked = !isCreate && archivedWatch === true
  const lockedNoteId = 'event-form-archived-lock-note'

  const handleColorChange = (color: string, field: ColorField) => {
    field.onChange(color)
  }

  // Preview live : couleur + type/durée debouncés à 150 ms (perf).
  const rawColor = useWatch({ control: form.control, name: 'color' })
  const rawTitle = useWatch({ control: form.control, name: 'title' })
  const rawType = useWatch({ control: form.control, name: 'type' })
  const rawDurationValue = useWatch({ control: form.control, name: 'durationValue' })
  const rawDurationUnit = useWatch({ control: form.control, name: 'durationUnit' })
  const previewColor = useDebounced(rawColor)
  const previewTitle = useDebounced(rawTitle)
  const previewType = useDebounced(rawType)
  const previewDurationValue = useDebounced(rawDurationValue)
  const previewDurationUnit = useDebounced(rawDurationUnit)

  const validPreviewColor =
    previewColor && HEX_COLOR_REGEX.test(previewColor) ? previewColor : undefined

  // #review S46 — `eventEditSchema.type` reste `z.string()` (le backend n'a AUCUNE
  // contrainte d'enum sur `type` : toute valeur hors `duration` est traitée comme
  // `single`, cf. br-events §1). L'aperçu, lui, expose le domaine FERMÉ : on normalise
  // ici, à la frontière, plutôt que d'élargir le type du composant (ni de caster).
  const previewEventType: PreviewEventType = previewType === 'duration' ? 'duration' : 'single'

  const isRecurringWatch = useWatch({ control: form.control, name: 'isRecurring' })

  // #315 — dates débouncées elles aussi : la mini-frise recalcule sa fenêtre à
  // partir de `startDate`/`endDate`, une saisie non débouncée la ferait glisser
  // à chaque frappe (BR-EVE-017, cf. `useDebounced`).
  const previewStartDate = useDebounced(useWatch({ control: form.control, name: 'startDate' }))
  const previewEndDate = useDebounced(useWatch({ control: form.control, name: 'endDate' }))

  // #300 — libellé de récurrence, composé de clés i18n EXISTANTES (`form.recurring`
  // + `units.*`) → aucune clé nouvelle, parité 4 locales préservée par construction.
  // #315 — désormais rendu DANS la légende de la mini-frise (testid inchangé).
  const rawRecurrenceUnit = useWatch({ control: form.control, name: 'recurrenceUnit' })
  const previewIsRecurring = useDebounced(isRecurringWatch)
  const previewRecurrenceUnit = useDebounced(rawRecurrenceUnit)
  const previewRecurrence =
    previewIsRecurring && previewRecurrenceUnit
      ? `${t('recurring')} · ${tUnits(RECURRENCE_UNIT_KEY[previewRecurrenceUnit])}`
      : null

  // #67 — Aperçu de troncature : horizon de 5 ans, plafond seulement pour une fin très
  // lointaine (POST /events/recurrence-preview, #439).
  // `recurrenceEndDate` débouncée comme les autres watches : la query se recalcule
  // quand l'utilisateur pose/déplace la borne (le hint disparaît dès que `count`
  // ne tronque plus → `capped:false`). Le hook s'auto-désactive tant que la
  // récurrence n'est pas active + startDate/unit définis (cf. `enabled`).
  //
  // `&& !isCreate` : le champ `recurrenceEndDate` — et donc le hint qu'il porte —
  // n'existe qu'en mode edit (BR-EVE-012 : hors DTO de création). Sans cette garde,
  // configurer une récurrence à la CRÉATION déclenchait un appel réseau débouncé dont
  // le résultat n'était jamais affichable. Triage clôture S69.
  const previewRecurrenceEndDate = useDebounced(
    useWatch({ control: form.control, name: 'recurrenceEndDate' }),
  )
  const { data: recurrencePreview } = useRecurrencePreview({
    isRecurring: Boolean(previewIsRecurring) && !isCreate,
    startDate: previewStartDate,
    recurrenceUnit: previewRecurrenceUnit,
    recurrenceEndDate: previewRecurrenceEndDate,
  })
  const recurrenceCapped = recurrencePreview?.capped === true

  /**
   * #79 — Rangée d'actions (supprimer / annuler / soumettre) extraite en variable pour
   * pouvoir être rendue à DEUX endroits SANS être dupliquée : en flux (défaut, desktop
   * et drawer — comportement historique strictement inchangé) ou PORTALISÉE dans le
   * pied fourni par le parent (bottom sheet mobile, #79). Un portail React conserve
   * l'arbre React (contexte RHF, handlers) mais PAS la parenté DOM : le bouton de
   * soumission porte donc `form={formId}` (cf. `formId`).
   */
  /**
   * #315 — Preview live (debounce 150 ms) : MINI-FRISE du handoff §6 (règle + TODAY +
   * occurrence fantôme pointillée + légende « prochaine occurrence »). Remplace le bloc
   * coloré simple du Sprint 44 (écart assumé DEC-S44-002). Les testids
   * `event-form-preview` et `event-form-preview-recurrence` sont PRÉSERVÉS
   * (tests #66/#300, E2E #314).
   *
   * #326 — Extrait en variable pour être rendu à DEUX endroits SANS duplication de
   * markup (même technique qu'`actionsRow`) : en flux sous le champ Couleur (défaut)
   * ou PORTALISÉ dans le nœud d'en-tête fourni par le parent (aperçu épinglé,
   * handoff §6).
   *
   * ⚠ #495 — l'ÉDITION n'est plus « inchangée » : `TimelineEditHost` épingle lui aussi,
   * mais seulement À PARTIR de 640px. Sous 640px (bottom sheet) il passe
   * `previewPortalNode={null}` et l'aperçu retombe en flux. Le repli en flux n'est donc
   * plus « la surface d'édition », c'est « toute surface qui ne fournit pas de nœud ».
   */
  /**
   * #325 + correctif review S70 — classe du libellé « Aperçu », CONDITIONNELLE au
   * CHEMIN DE RENDU. `previewBlock` est UNE seule variable rendue à deux endroits
   * (cf. ci-dessous) : reclasser le libellé « sur la variable » le reclassait donc
   * sur TOUTES les surfaces, alors que le motif de #325 n'existe que sur une seule.
   *
   * ÉPINGLÉ (`previewPortalNode` fourni — drawer de CRÉATION >= lg, #326) :
   * `.mt-drawer__label`. Depuis que #326 a fait remonter l'aperçu au-dessus du pli,
   * ce libellé jouxte le titre du drawer (19px display) et le concurrençait, alors
   * qu'il nomme un bloc. `.mt-drawer__label` est le style que le DS réserve
   * exactement à ce rôle (mono 10px capitales, `ink-muted`) — déjà porté par
   * `.mt-drawer__field` dans le même panneau. Aucune couleur littérale : la classe
   * est theme-aware par ses tokens.
   *
   * #495 — La même justification vaut mot pour mot sur la surface d'ÉDITION : depuis
   * cette issue, `TimelineEditHost` épingle l'aperçu DANS son bloc d'en-tête, au
   * contact immédiat de `DialogTitle` (20px gras). La bascule de classe y est donc
   * VOULUE, pas subie. `.mt-drawer__label` est un sélecteur DS de premier niveau
   * (`timeline.css:325`), il ne requiert aucun ancêtre `.mt-drawer` : il s'applique
   * tel quel sur cette surface Tailwind.
   *
   * EN FLUX (les chemins qui ne fournissent PAS la prop : la bottom sheet de
   * création < 1024px et le dialog d'édition < 640px) : classe HISTORIQUE,
   * strictement inchangée. Aucun de ces chemins ne place le libellé au contact d'un
   * titre → aucun mandat pour le reclasser (PAT-S44-001).
   * ⚠ `text-sm` rend **17px** ici (l'échelle du DS Graphite écrase celle de Tailwind,
   * [[PIT-S49-002]]) : c'est l'état d'origine à préserver, pas une valeur à corriger.
   */
  const previewLabelClassName = previewPortalNode
    ? 'mt-drawer__label mb-2'
    : 'text-ink mb-2 text-sm'

  const previewBlock = (
    <div>
      <div className={previewLabelClassName}>{tDetails('preview')}</div>
      <EventPreviewTimeline
        title={previewTitle}
        color={validPreviewColor}
        type={previewEventType}
        durationValue={previewDurationValue}
        durationUnit={previewDurationUnit}
        startDate={previewStartDate}
        endDate={previewEndDate}
        isRecurring={previewIsRecurring}
        recurrenceUnit={previewRecurrenceUnit}
        recurrenceLabel={previewRecurrence}
      />
    </div>
  )

  /**
   * S86 (revue E2E #618) — PIED DE LA BOTTOM SHEET à 320 px.
   *
   * Portalisé dans `.mt-sheet__footer` (padding `--space-5` des deux côtés, 280 px utiles
   * à 320 px), le rang [Supprimer] + [Annuler][Enregistrer] ne tenait pas sur UNE ligne :
   * boutons `whitespace-nowrap`, aucun retour → le groupe sortait de l'écran (mesuré à
   * 320 px : 376 px en `fr`, 346 en `es`, 379 en `de`). En pied, le rang et le groupe
   * passent donc à la ligne : le groupe va sous « Supprimer », calé à droite par
   * `ms-auto`, et ses deux boutons ne se séparent qu'en dernier recours. L'ordre DOM
   * est inchangé (pas de `*-reverse`) : ordre visuel = ordre de tabulation. Aucune
   * réduction de police ni libellé raccourci.
   *
   * EN FLUX (drawer >= lg) : classes historiques strictement inchangées.
   */
  const actionsRow = (
    <div
      className={
        footerPortalNode
          ? 'flex w-full flex-wrap items-center justify-between gap-2'
          : 'border-rule flex items-center justify-between border-t pt-4'
      }
    >
      {isEdit ? (
        <Button
          type="button"
          variant="ghost"
          className={cn('text-destructive', TOUCH_TARGET_BUTTON)}
          onClick={() => setDeleteOpen(true)}
          disabled={submitting || !isOnline}
          title={!isOnline ? tNet('offline.hint') : undefined}
          data-testid="event-form-delete"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          {tCommon('buttons.delete')}
        </Button>
      ) : (
        <span />
      )}
      <div className={footerPortalNode ? 'ms-auto flex flex-wrap justify-end gap-2' : 'flex gap-2'}>
        <Button
          type="button"
          variant="outline"
          className={cn(
            'border-rule-emphasis text-ink-muted hover:bg-surface-2',
            TOUCH_TARGET_BUTTON,
          )}
          onClick={onCancel}
          disabled={submitting}
        >
          {tCommon('buttons.cancel')}
        </Button>
        <Button
          ref={submitButtonRef}
          type="submit"
          form={formId}
          className={cn('bg-accent hover:bg-accent-hover text-accent-ink', TOUCH_TARGET_BUTTON)}
          disabled={submitting || !isOnline}
          title={!isOnline ? tNet('offline.hint') : undefined}
          data-testid="event-form-submit"
        >
          {submitting && <Spinner label={tCommon('loading.saving')} className="text-current" />}
          {/* #300 — libellé create : clé EXISTANTE `form.submit`
                        (« Ajouter l'événement »), déjà traduite dans les 4 locales. */}
          {submitting
            ? tCommon('loading.saving')
            : isCreate
              ? t('submit')
              : tCommon('buttons.save')}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <Form {...form}>
        <form
          ref={formRef}
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          // Cible de REPLI du focus à la fermeture du `ConflictDialog` (cf. `formRef`) :
          // focalisable par script seulement, hors de l'ordre de tabulation.
          tabIndex={-1}
          className="space-y-4"
          data-testid="event-form"
        >
          {/* #review S42 (BR-EVE-015) — `version` optimiste rendue EXPLICITE : champ
              registered (Controller) plutôt que survie via `defaultValues` non-enregistré.
              Robuste à un futur `reset()`/`setValue`. Non éditable (hidden), Controller
              conserve le type (number|null) sans coercion DOM → threadée telle quelle
              dans le PATCH (arme le 409 déterministe #231). */}
          <Controller
            control={form.control}
            name="version"
            render={({ field }) => (
              <input
                type="hidden"
                name={field.name}
                ref={field.ref}
                value={field.value ?? ''}
                readOnly
                data-testid="event-form-version"
              />
            )}
          />
          <Card className="bg-surface border-rule shadow-md">
            <CardContent className="space-y-4 p-4">
              {/* #230 — Un champ désactivé doit rester COMPRÉHENSIBLE (règle a11y du
                  pack frontend) : le grisage seul n'explique rien. Ce bloc est rendu
                  EN TÊTE, au contact des champs verrouillés, alors que le toggle qui
                  en est la cause vit tout en bas du formulaire. */}
              {locked && (
                <div
                  id={lockedNoteId}
                  role="note"
                  className="bg-surface-2 border-rule text-ink-muted flex items-start gap-2 rounded-md border p-3 text-sm"
                  data-testid="event-form-archived-lock-note"
                >
                  <Archive className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t('archivedLockNote')}</span>
                </div>
              )}

              {/* Titre — BR-EVE-003 (required, 1..100). */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-ink">{t('name')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('namePlaceholder')}
                        data-testid="event-form-title-input"
                        {...field}
                        disabled={locked}
                        aria-describedby={locked ? lockedNoteId : undefined}
                        className="bg-surface-2 text-ink border-rule-emphasis"
                      />
                    </FormControl>
                    <FormMessage data-testid="event-form-title-error" />
                  </FormItem>
                )}
              />

              {/* Type. */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-ink">{t('type')}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={locked}
                    >
                      <FormControl>
                        <SelectTrigger
                          className="bg-surface-2 text-ink border-rule-emphasis"
                          data-testid="event-form-type-trigger"
                          aria-describedby={locked ? lockedNoteId : undefined}
                        >
                          <SelectValue placeholder={t('typePlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-surface-2 text-ink border-rule-strong">
                        <SelectItem value="duration">{tTypes('duration')}</SelectItem>
                        <SelectItem value="single">{tTypes('single')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {rawType === 'duration' && (
                <div className="flex space-x-4">
                  <FormField
                    control={form.control}
                    name="durationValue"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel className="text-ink">{t('durationValue')}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            data-testid="event-form-duration-value"
                            {...field}
                            value={field.value ?? ''}
                            disabled={locked}
                            aria-describedby={locked ? lockedNoteId : undefined}
                            className="bg-surface-2 text-ink border-rule-emphasis"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="durationUnit"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel className="text-ink">{t('durationUnit')}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={locked}
                        >
                          <FormControl>
                            <SelectTrigger
                              className="bg-surface-2 text-ink border-rule-emphasis"
                              aria-describedby={locked ? lockedNoteId : undefined}
                            >
                              <SelectValue placeholder={t('durationUnitPlaceholder')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-surface-2 text-ink border-rule-strong">
                            <SelectItem value="days">{tUnits('days')}</SelectItem>
                            <SelectItem value="weeks">{tUnits('weeks')}</SelectItem>
                            <SelectItem value="months">{tUnits('months')}</SelectItem>
                            <SelectItem value="years">{tUnits('years')}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Dates début/fin — BR-EVE-002 (endErr). Champs optionnels : si les
                  deux sont renseignés, la garde `endDate >= startDate` s'applique.
                  #300 — `endDate` MASQUÉE au create : le backend la CALCULE depuis
                  `type`+durée (BR-EVE-003) et ignore toute valeur envoyée. La saisir
                  serait sans effet. `startDate` reste offerte (BR-EVE-005 : absente ⇒
                  `LocalDate.now()` backend) et occupe alors toute la largeur. */}
              <div className="flex space-x-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="text-ink">{t('startDate')}</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          data-testid="event-form-start-date"
                          {...field}
                          value={field.value ?? ''}
                          disabled={locked}
                          aria-describedby={locked ? lockedNoteId : undefined}
                          className="bg-surface-2 text-ink border-rule-emphasis"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!isCreate && (
                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel className="text-ink">{t('endDate')}</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            data-testid="event-form-end-date"
                            {...field}
                            value={field.value ?? ''}
                            disabled={locked}
                            aria-describedby={locked ? lockedNoteId : undefined}
                            className="bg-surface-2 text-ink border-rule-emphasis"
                          />
                        </FormControl>
                        <FormMessage data-testid="event-form-end-error" />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              {/* #79 — APERÇU RÉDUIT (`compact`) : sous 600 px de hauteur visible (clavier
                  virtuel ouvert sur mobile), récurrence et couleur sont RETIRÉES du rendu
                  pour laisser la place aux champs primaires (titre, type/durée, date) et
                  au pied d'actions. Sans effet métier : `isRecurring=false` et
                  `color=DEFAULT_COLOR` restent dans l'état RHF (`shouldUnregister` vaut
                  false par défaut → une valeur non MONTÉE reste SOUMISE) et partent donc
                  au backend inchangées (BR-EVE-007 / BR-EVE-009). Défaut `false` → aucun
                  consommateur existant n'est affecté. */}
              {!compact && (
                <>
                  {/* Récurrence — BR-EVE-006 (seriesErr) + recurrenceEndDate (BR-EVE-012). */}
                  <div className="border-rule space-y-4 border-t pt-4">
                    <FormField
                      control={form.control}
                      name="isRecurring"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-y-0 space-x-3">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={locked}
                              aria-describedby={locked ? lockedNoteId : undefined}
                              data-testid="event-form-recurring-toggle"
                              // #754 — case 16×16 : zone tactile 44×44 en mobile par
                              // pseudo-élément (PAT-S24-002), boîte visible inchangée.
                              className={cn('data-[state=checked]:bg-accent', TOUCH_TARGET_HITBOX)}
                            />
                          </FormControl>
                          <FormLabel className="text-ink cursor-pointer font-normal">
                            {t('recurring')}
                          </FormLabel>
                        </FormItem>
                      )}
                    />

                    {isRecurringWatch && (
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="recurrenceUnit"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-ink">{t('recurrenceUnit')}</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                disabled={locked}
                              >
                                <FormControl>
                                  <SelectTrigger
                                    className="bg-surface-2 text-ink border-rule-emphasis"
                                    data-testid="event-form-recurrence-trigger"
                                    aria-describedby={locked ? lockedNoteId : undefined}
                                  >
                                    <SelectValue placeholder={t('recurrenceUnitPlaceholder')} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-surface-2 text-ink border-rule-strong">
                                  {/* #331 — testid dérivé de la `value` (jamais du libellé i18n,
                                  qui change avec la locale). Radix ne répercute pas `value`
                                  sur le DOM : sans cet attribut, les specs ciblent par index. */}
                                  <SelectItem
                                    value="WEEK"
                                    data-testid="recurrence-unit-option-WEEK"
                                  >
                                    {tUnits('weeks')}
                                  </SelectItem>
                                  <SelectItem
                                    value="MONTH"
                                    data-testid="recurrence-unit-option-MONTH"
                                  >
                                    {tUnits('months')}
                                  </SelectItem>
                                  <SelectItem
                                    value="YEAR"
                                    data-testid="recurrence-unit-option-YEAR"
                                  >
                                    {tUnits('years')}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage data-testid="event-form-series-error" />
                            </FormItem>
                          )}
                        />

                        {/* #300 — hors DTO create (BR-EVE-012 : `recurrenceEndDate` PATCH-only). */}
                        {!isCreate && (
                          <FormField
                            control={form.control}
                            name="recurrenceEndDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-ink">{t('recurrenceEndDate')}</FormLabel>
                                <FormControl>
                                  <Input
                                    type="date"
                                    data-testid="event-form-recurrence-end-date"
                                    {...field}
                                    value={field.value ?? ''}
                                    disabled={locked}
                                    aria-describedby={locked ? lockedNoteId : undefined}
                                    className="bg-surface-2 text-ink border-rule-emphasis"
                                  />
                                </FormControl>
                                <p className="text-ink-muted text-xs">{t('recurrenceEndHint')}</p>
                                {/* #67 — hint NON bloquant : la série est tronquée (flag `capped` de la
                                    preview #439) par l'horizon de 5 ans sans date de fin, ou
                                    par le plafond MAX_OCCURRENCES (4000) pour une date de fin
                                    très lointaine.
                                    Ton informatif (pas d'erreur, pas de rouge), voisin de
                                    `recurrenceEndHint`. Ne conditionne RIEN de la soumission.
                                    Disparaît dès qu'une borne rapproche la fin et lève la troncature. */}
                                {recurrenceCapped && (
                                  <p
                                    role="status"
                                    aria-live="polite"
                                    className="text-ink-muted text-xs"
                                    data-testid="event-form-recurrence-capped-hint"
                                  >
                                    {t('recurrenceCappedHint')}
                                  </p>
                                )}
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Couleur unique (design v3 #44) + validation hex (BR-EVE-009).
                      #577 — palette curatée (12 tokens `--evt-*`) + repli
                      « Personnalisé » (picker libre), composant partagé avec les
                      catégories. Le champ hexadécimal est CONSERVÉ en dessous : il
                      reflète la valeur quelle qu'elle soit (saisir un hex de la
                      palette y coche la pastille) et plusieurs E2E le pilotent.
                      Sa place relève de la refonte de ce formulaire (#617/#618),
                      pas de #577. Une couleur stockée hors palette s'ouvre en
                      « Personnalisé » et repart INCHANGÉE (DEC-S84-001). */}
                  <div className="border-rule space-y-4 border-t pt-4">
                    <FormField
                      control={form.control}
                      name="color"
                      render={({ field }) => (
                        <FormItem className="relative">
                          <FormLabel className="text-ink m-0 font-medium">
                            {tDetails('color')}
                          </FormLabel>
                          <PaletteColorPicker
                            value={field.value}
                            onChange={(color) => handleColorChange(color, field)}
                            label={tDetails('color')}
                            testIdPrefix="event-form"
                            disabled={locked}
                            describedBy={locked ? lockedNoteId : undefined}
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={field.value ?? ''}
                              onChange={(e) => handleColorChange(e.target.value, field)}
                              onBlur={field.onBlur}
                              disabled={locked}
                              aria-describedby={locked ? lockedNoteId : undefined}
                              data-testid="event-form-color-input"
                              // #383-fix (S58) — PAS de `focus:border-transparent` ici. Cette
                              // classe n'avait de sens qu'appariée au `focus:ring-2` retiré par
                              // #383 : l'anneau remplaçait la bordure escamotée. Seule, elle
                              // FAISAIT DISPARAÎTRE la silhouette du champ au focus sans rien
                              // mettre en place — le contour du DS est posé 2px PLUS LOIN
                              // (`outline-offset: 2px`), il ne bouche pas ce trou.
                              // #754 — champ natif hors primitive `Input` : il reçoit le
                              // même agrandissement mobile que la primitive (DEC-S99-001).
                              className="bg-surface-2 text-ink border-rule-emphasis flex-1 rounded-md border px-3 py-2 text-sm max-md:h-11"
                            />
                          </div>
                          <FormMessage data-testid="event-form-color-error" />
                        </FormItem>
                      )}
                    />

                    {/* #326 — L'aperçu n'est rendu ICI (en flux, sous la couleur) que
                    si AUCUN nœud de portail n'est fourni : c'est le comportement
                    historique des surfaces d'édition. Le drawer de CRÉATION fournit
                    `previewPortalNode` et récupère le même bloc épinglé en haut. */}
                    {previewPortalNode ? null : previewBlock}
                  </div>
                </>
              )}

              {/* Archivage — BR-EVE-013 (archived PATCH-only). #300 : MASQUÉ au create,
                  le champ est absent d'`EventCreationRequest` (un event ne peut pas
                  naître archivé) ; l'afficher promettrait une option inexistante.
                  #230 : SEUL champ qui reste actionnable quand `locked` — c'est ce qui
                  garantit que le DÉSARCHIVAGE reste possible. */}
              {!isCreate && (
                <div className="border-rule space-y-4 border-t pt-4">
                  <FormField
                    control={form.control}
                    name="archived"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-y-0 space-x-3">
                        <FormControl>
                          <Switch
                            // #754 — piste 38×22 : zone tactile 44×44 en mobile par
                            // pseudo-élément sur le `<label>` (PAT-S24-002).
                            className={TOUCH_TARGET_HITBOX}
                            checked={field.value ?? false}
                            /**
                             * #230 — ARCHIVER passe par une CONFIRMATION (effet quota
                             * BR-EVE-011) : on n'appelle PAS `field.onChange` ici, on
                             * ouvre le dialog. La checkbox étant contrôlée, elle reste
                             * visuellement décochée tant que le dialog n'a pas été
                             * confirmé — annuler ne laisse donc aucun état incohérent.
                             * DÉSARCHIVER est immédiat : c'est l'action de sortie du
                             * verrou, la freiner enfermerait l'utilisateur.
                             */
                            onChange={(e) => {
                              if (e.target.checked) setArchiveConfirmOpen(true)
                              else field.onChange(false)
                            }}
                            disabled={submitting}
                            data-testid="event-form-archived-toggle"
                          />
                        </FormControl>
                        <FormLabel className="text-ink cursor-pointer font-normal">
                          {t('archived')}
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Erreur générique 4xx/5xx (le 409 optimistic ouvre le ConflictDialog). */}
              {submitState === 'error' && (
                <p
                  role="alert"
                  className="text-destructive text-sm"
                  data-testid="event-form-error"
                  data-reason="error"
                >
                  {tErr('submitError')}
                </p>
              )}

              {/* #766 — 403 : cause explicite inline (le toast global est coupé par
                  l'opt-out `HANDLES_FORBIDDEN_INLINE` du PATCH, cf. useEventEditConflict). */}
              {submitState === 'forbidden' && (
                <p
                  role="alert"
                  className="text-destructive text-sm"
                  data-testid="event-form-error"
                  data-reason="forbidden"
                >
                  {tErr('forbidden')}
                </p>
              )}

              {submitState === 'quota' && (
                <p
                  role="alert"
                  className="text-destructive text-sm"
                  data-testid="event-form-error"
                  data-reason="quota"
                >
                  {tErr('quota')}
                </p>
              )}

              {/* #326 — Aperçu ÉPINGLÉ : rendu dans le nœud du parent, hors de sa zone
                  de défilement. Gardé par `!compact` — l'aperçu réduit (#79, clavier
                  virtuel) le retire de PARTOUT, le nœud hôte reste alors vide. */}
              {!compact && previewPortalNode ? createPortal(previewBlock, previewPortalNode) : null}

              {footerPortalNode ? createPortal(actionsRow, footerPortalNode) : actionsRow}
            </CardContent>
          </Card>
        </form>
      </Form>

      {/* #230 — Confirmation d'archivage (BR-EVE-011 : l'event sort des actifs).
          `shouldDirty` : sans lui, un formulaire dont SEUL `archived` a changé
          resterait `isDirty === false` (l'état de dirty est utilisé par les gardes de
          navigation et les futurs « modifications non enregistrées »). */}
      {!isCreate && (
        <ArchiveConfirmDialog
          open={archiveConfirmOpen}
          onOpenChange={setArchiveConfirmOpen}
          onConfirm={() => {
            form.setValue('archived', true, { shouldDirty: true })
            setArchiveConfirmOpen(false)
          }}
        />
      )}

      {/* Suppression (mode édition) — réutilise DeleteConfirmDialog #65, variante event. */}
      {isEdit && onDelete && (
        <DeleteConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          variant="event"
          isRecurring={eventIsRecurring}
          onConfirm={onDelete}
        />
      )}

      {/* Conflit d'édition concurrente (409 optimistic, #77) — Dialog DS partagé.
          Ouverture dérivée de `submitState`. Fermeture (Échap/annuler/après reload)
          → `onConflictDismiss` pour que le parent repasse `submitState` à idle.
          `testId` préservé = `event-form-conflict` (tests existants #66). */}
      <ConflictDialog
        open={submitState === 'conflict'}
        onOpenChange={(next) => {
          if (!next) onConflictDismiss?.()
        }}
        onReload={() => onReload?.()}
        serverEvent={conflictServerEvent}
        localValues={conflictLocalValues}
        onKeepMine={() => onKeepMine?.()}
        onTakeServer={() => onTakeServer?.()}
        isSubmitting={submitting}
        keepMineExhausted={keepMineExhausted}
        onCloseAutoFocus={handleConflictCloseAutoFocus}
        testId="event-form-conflict"
      />
    </>
  )
}

export default EventEditForm
