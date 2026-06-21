import * as React from "react";

/**
 * Report stat card — a question-style label and one big number.
 *
 * @startingPoint section="Data" subtitle="Report stat card with big number" viewport="700x160"
 */
export interface StatCardProps {
  /** Short question-style label, e.g. "كسبت كام الشهر ده؟". */
  label: string;
  value: number | string;
  /** Render value via MoneyAmount (currency + tabular). */
  money?: boolean;
  /** Tints the number: in = green, out = red. */
  tone?: "neutral" | "in" | "out";
  /** Optional sub-line beneath the number. */
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  style?: React.CSSProperties;
}

export function StatCard(props: StatCardProps): JSX.Element;
