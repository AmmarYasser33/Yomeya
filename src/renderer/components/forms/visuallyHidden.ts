import type * as React from 'react'

/**
 * Off-screen but focusable and still announced — for a native control whose visible expression is a
 * styled label around it (a segment, a switch track). `display: none` / `visibility: hidden` would
 * take the control out of the accessibility tree and out of the tab order with it.
 */
export const VISUALLY_HIDDEN: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
}
