import * as React from "react";

/**
 * The giant total panel — the running invoice total as the hero number.
 *
 * @startingPoint section="POS" subtitle="Giant invoice total panel" viewport="520x160"
 */
export interface TotalPanelProps {
  total: number;
  itemCount?: number;
  /** Invoice-level discount; shown only when > 0. */
  discount?: number;
  style?: React.CSSProperties;
}

export function TotalPanel(props: TotalPanelProps): JSX.Element;
