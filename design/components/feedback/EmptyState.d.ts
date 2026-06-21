import * as React from "react";

/**
 * Empty state — one reassuring sentence + one clear CTA.
 *
 * @startingPoint section="Feedback" subtitle="Empty state: one sentence + one CTA" viewport="700x320"
 */
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title?: React.ReactNode;
  message?: React.ReactNode;
  /** A single primary action node. */
  action?: React.ReactNode;
  style?: React.CSSProperties;
}
export function EmptyState(props: EmptyStateProps): JSX.Element;
