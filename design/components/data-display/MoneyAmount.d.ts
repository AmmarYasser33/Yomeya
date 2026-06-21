import * as React from "react";

/**
 * Money value formatted the Yomeya way — Latin tabular figures,
 * thousands separators, currency suffix after the number, forced LTR.
 *
 * @startingPoint section="Data" subtitle="Money value with strict color semantics" viewport="700x140"
 */
export interface MoneyAmountProps {
  /** Number or numeric string. */
  value: number | string;
  /** Strict semantics: in = green, out = red, neutral/muted/onBrand otherwise. */
  tone?: "neutral" | "in" | "out" | "muted" | "onBrand";
  /** sm | md | lg | xl(56px hero total). */
  size?: "sm" | "md" | "lg" | "xl";
  /** Show an explicit +/− sign. */
  showSign?: boolean;
  /** Currency suffix; default "ج.م". Pass "" to hide. */
  currency?: string;
  weight?: number;
  style?: React.CSSProperties;
}

export function MoneyAmount(props: MoneyAmountProps): JSX.Element;
