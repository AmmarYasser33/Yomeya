import * as React from "react";

/**
 * Customer / supplier ledger card with balance, debt-aging and action.
 *
 * @startingPoint section="POS" subtitle="Customer/supplier ledger card" viewport="440x220"
 */
export interface LedgerCardProps {
  name: string;
  /** Outstanding balance; 0 or less = settled. */
  balance: number;
  /** customer = "ليك عند" (collect); supplier = "عليك لـ" (pay). */
  type?: "customer" | "supplier";
  /** Debt age in days — drives the aging badge for customers. */
  ageDays?: number;
  phone?: string;
  /** Small note line, e.g. last activity. */
  lastNote?: React.ReactNode;
  onAction?: () => void;
  style?: React.CSSProperties;
}

export function LedgerCard(props: LedgerCardProps): JSX.Element;
