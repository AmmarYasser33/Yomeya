import * as React from "react";

export interface VariantColor {
  name: string;
  /** Optional CSS color for the swatch dot. */
  swatch?: string;
}

/**
 * Size × color variant grid with per-cell stock counts.
 *
 * @startingPoint section="POS" subtitle="Size × color variant grid with stock" viewport="520x320"
 */
export interface VariantPickerProps {
  sizes: string[];
  colors: VariantColor[];
  /** Stock keyed by `${size}|${color}`. Missing = 0 (out). */
  stock: Record<string, number>;
  /** At or below this count, the cell shows amber (low). Default 2. */
  lowAt?: number;
  onPick?: (size: string, color: string) => void;
  style?: React.CSSProperties;
}

export function VariantPicker(props: VariantPickerProps): JSX.Element;
