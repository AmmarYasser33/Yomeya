import * as React from "react";

/**
 * Backup status pill — persistent reassurance in the top bar.
 *
 * @startingPoint section="Feedback" subtitle="Backup status pill (✅ آخر نسخة)" viewport="700x100"
 */
export interface BackupPillProps {
  /** ok = calm green, syncing = amber, stale = red nudge. */
  status?: "ok" | "syncing" | "stale";
  /** Human time string, e.g. "النهارده 10:42م". */
  time?: string;
  style?: React.CSSProperties;
}
export function BackupPill(props: BackupPillProps): JSX.Element;
