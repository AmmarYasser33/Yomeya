import * as React from "react";

/** Small status pill; tones map to the strict color semantics. */
export interface BadgeProps {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "success" | "warn" | "danger";
  /** Filled (higher-emphasis) variant. */
  solid?: boolean;
  icon?: React.ReactNode;
  style?: React.CSSProperties;
}
export function Badge(props: BadgeProps): JSX.Element;

/** Debt-aging badge — picks tone & copy from the age in days (>30 = red overdue). */
export interface DebtAgeBadgeProps {
  days: number;
  style?: React.CSSProperties;
}
export function DebtAgeBadge(props: DebtAgeBadgeProps): JSX.Element;
