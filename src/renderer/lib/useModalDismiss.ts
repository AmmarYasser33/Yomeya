import * as React from 'react'

// Shared dismiss behavior for the hand-built flex-overlay modals (customer/supplier/picker/pay/
// collect/purchase) so they match the Radix dialogs' keyboard contract: Escape closes the modal
// while it is open. Backdrop-click dismissal is wired per-modal on the scrim element. Pairs with the
// `aria-labelledby` + title `id` each modal sets, covering WCAG 2.1.1 (Keyboard) and 4.1.2 (Name).
export function useEscapeToClose(open: boolean, onClose: () => void): void {
  React.useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
}
