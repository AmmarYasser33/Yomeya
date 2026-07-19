// Print a self-contained HTML document (the onboarding A4 guide, or a barcode-sticker SVG sheet wrapped
// in minimal HTML) via a hidden, same-origin iframe. The content is Main-generated inline markup with no
// external refs and no scripts, so srcdoc is CSP-safe. We print the iframe's own window, then remove it.
export function printHtml(html: string): void {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  const cleanup = (): void => { window.setTimeout(() => iframe.remove(), 1000) }
  iframe.onload = (): void => {
    const win = iframe.contentWindow
    if (!win) { iframe.remove(); return }
    win.addEventListener('afterprint', cleanup)
    win.focus()
    win.print()
    window.setTimeout(cleanup, 60_000) // fallback if afterprint never fires
  }
  iframe.srcdoc = html
  document.body.appendChild(iframe)
}
