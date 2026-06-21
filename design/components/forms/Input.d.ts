import * as React from "react";

/**
 * Yomeya text input — large, warm, with optional icon/label/hint/error.
 *
 * @startingPoint section="Forms" subtitle="Large warm text input with label & hint" viewport="700x160"
 */
export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "style"> {
  /** Field label rendered above the control. */
  label?: string;
  /** Helper text below the field. */
  hint?: string;
  /** Error message — turns the border/hint red. */
  error?: string;
  /** Leading icon node. */
  icon?: React.ReactNode;
  /** Use tabular LTR numeric font (money / quantities). */
  numeric?: boolean;
  /** Trailing suffix, e.g. "ج.م". */
  suffix?: React.ReactNode;
  /** Prominent (hero) variant: rests on white with a visible hairline border instead of the borderless sunken fill. */
  prominent?: boolean;
  style?: React.CSSProperties;
}

export function Input(props: InputProps): JSX.Element;
