// Tab may otherwise skip links entirely on WebKit, leaving the next
// focus target behind an open overlay. Keep all visible controls in order.
export function cycleMenu(root: Element, e: KeyboardEvent) {
  if (e.key !== 'Tab' || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return
  const controls = [...root.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')]
    .filter(el => el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
  const i = controls.findIndex(el => el === document.activeElement)
  if (i === -1) return
  e.preventDefault()
  controls[(i + (e.shiftKey ? -1 : 1) + controls.length) % controls.length].focus()
}
