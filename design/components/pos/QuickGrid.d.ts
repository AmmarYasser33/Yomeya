import * as React from "react";

export interface QuickItem {
  name: string;
  price: number;
}

/**
 * Top-12 quick-grid of best-selling item tiles.
 *
 * @startingPoint section="POS" subtitle="Quick-grid of best-selling items" viewport="360x420"
 */
export interface QuickGridProps {
  items: QuickItem[];
  /** Columns in the grid (default 2). */
  columns?: number;
  onPick?: (item: QuickItem) => void;
  style?: React.CSSProperties;
}

export function QuickGrid(props: QuickGridProps): JSX.Element;
