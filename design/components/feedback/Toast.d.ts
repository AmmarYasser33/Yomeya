import * as React from "react";

/** Non-blocking toast — gentle, reassuring; never modal. */
export interface ToastProps {
  title?: React.ReactNode;
  message?: React.ReactNode;
  /** Semantic tone — success/warn/danger/info. */
  tone?: "success" | "warn" | "danger" | "info";
  icon?: React.ReactNode;
  onClose?: () => void;
  /** Optional inline action node (e.g. a ghost Button). */
  action?: React.ReactNode;
  style?: React.CSSProperties;
}
export function Toast(props: ToastProps): JSX.Element;
