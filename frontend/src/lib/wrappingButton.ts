/**
 * Bouton dont le libellé peut passer sur plusieurs lignes quand le texte est agrandi (#865,
 * WCAG 1.4.4). À poser en `className` : la primitive `Button` reste sur une ligne ailleurs.
 *
 * `h-auto min-h-9` : 36 px au texte normal, puis la hauteur suit le libellé. `py-1` et non
 * `py-2` : une ligne de 24 px et ses marges doivent tenir dans ces 36 px, bordure comprise.
 * `anywhere` et non `break-words` : le bouton est `inline-flex`, seul `anywhere` réduit la
 * largeur minimale de son texte.
 */
export const WRAPPING_BUTTON = 'h-auto min-h-9 py-1 whitespace-normal [overflow-wrap:anywhere]'
