/** Écart (px) entre l'événement et la bulle, puis entre la bulle et les bords visibles. */
const GAP_PX = 8
const EDGE_PX = 8

/**
 * Au-dessus de l'événement, dessous si la place manque, centrée sur sa partie visible.
 * `position:fixed` : la racine et la zone de défilement masquent leur débordement.
 */
export function placeBubble(
  bubble: HTMLElement,
  anchor: Element,
  scroller: Element,
  gutterPx: number,
): void {
  if (!anchor.isConnected) return
  const event = anchor.getBoundingClientRect()
  const frame = scroller.getBoundingClientRect()
  const { width, height } = bubble.getBoundingClientRect()
  const { clientWidth, clientHeight } = document.documentElement
  const minLeft = Math.max(frame.left, 0) + EDGE_PX
  const maxRight = Math.min(frame.right, clientWidth) - EDGE_PX

  const from = Math.max(event.left, frame.left + gutterPx)
  const to = Math.min(event.right, maxRight)
  const left = Math.max(minLeft, Math.min((from + to - width) / 2, maxRight - width))

  const above = event.top - GAP_PX - height
  const below = Math.min(event.bottom + GAP_PX, clientHeight - EDGE_PX - height)
  const top = above >= EDGE_PX ? above : Math.max(EDGE_PX, below)

  bubble.style.left = `${left}px`
  bubble.style.top = `${top}px`
}
