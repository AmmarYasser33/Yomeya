import { useEffect, useRef } from 'react'

export function useBarcodeWedge(onScan: (code: string) => void): void {
  const buf = useRef(''); const last = useRef(0)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = performance.now()
      if (t - last.current > 30) buf.current = ''
      last.current = t
      if (e.key === 'Enter') { if (buf.current.length >= 3) onScan(buf.current); buf.current = ''; return }
      if (e.key.length === 1) buf.current += e.key
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onScan])
}
