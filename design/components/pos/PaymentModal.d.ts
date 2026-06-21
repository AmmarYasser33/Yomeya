import * as React from "react";

/**
 * Cash payment modal — "استلمت كام؟" with automatic change calculation.
 *
 * @startingPoint section="POS" subtitle="Cash payment modal with change calc" viewport="560x520"
 */
export interface PaymentModalProps {
  /** Amount due. */
  total: number;
  open?: boolean;
  /** Called with { received, change } when confirmed (only if enough). */
  onConfirm?: (result: { received: number; change: number }) => void;
  onClose?: () => void;
  style?: React.CSSProperties;
}

export function PaymentModal(props: PaymentModalProps): JSX.Element;
