import * as React from "react";

/**
 * Yomeya primary action button. Always labelled (the brand forbids
 * icon-only controls); optional leading icon and trailing F-key badge.
 *
 * @startingPoint section="Buttons" subtitle="Labelled action button with F-key badge" viewport="700x180"
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button label — required. Never ship an icon-only button. */
  children: React.ReactNode;
  /** Visual intent. primary = ink brand; success/danger follow money semantics. */
  variant?: "primary" | "secondary" | "ghost" | "success" | "danger";
  /** Control height. md (48px) is default; lg (56px) for payment actions. */
  size?: "sm" | "md" | "lg";
  /** Optional leading icon node (e.g. a Lucide SVG). */
  icon?: React.ReactNode;
  /** Optional keyboard shortcut shown as a trailing badge, e.g. "F2". */
  fKey?: string;
  /** Stretch to fill the container width. */
  fullWidth?: boolean;
  disabled?: boolean;
}

export function Button(props: ButtonProps): JSX.Element;
