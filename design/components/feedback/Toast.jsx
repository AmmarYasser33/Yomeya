import React from "react";

const TOAST_TONES = {
  success: { bar: "var(--money-in-solid)", icon: "var(--money-in)", wash: "var(--money-in-wash)" },
  warn: { bar: "var(--warn-solid)", icon: "var(--warn)", wash: "var(--warn-wash)" },
  danger: { bar: "var(--money-out-solid)", icon: "var(--money-out)", wash: "var(--money-out-wash)" },
  info: { bar: "var(--brand)", icon: "var(--brand)", wash: "var(--brand-wash)" },
};

/**
 * Non-blocking toast. Warm card with a leading semantic bar. Used for
 * gentle, reassuring messages — never modal, never alarming.
 */
export function Toast({ title, message, tone = "info", icon = null, onClose, action = null, style = {} }) {
  const t = TOAST_TONES[tone] || TOAST_TONES.info;
  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        width: "380px",
        maxWidth: "100%",
        background: "var(--surface-card)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-lg)",
        borderInlineStart: `4px solid ${t.bar}`,
        padding: "14px 16px",
        ...style,
      }}
    >
      <span style={{ display: "inline-flex", width: 24, height: 24, color: t.icon, flex: "none", marginTop: 1 }} aria-hidden="true">
        {icon || (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5h.01" />
          </svg>
        )}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", fontWeight: "var(--weight-bold)", color: "var(--text-strong)" }}>{title}</div>}
        {message && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-muted)", marginTop: title ? 2 : 0, lineHeight: 1.5 }}>{message}</div>}
        {action && <div style={{ marginTop: 10 }}>{action}</div>}
      </div>
      {onClose && (
        <button onClick={onClose} aria-label="إغلاق" style={{ flex: "none", border: "none", background: "transparent", cursor: "pointer", color: "var(--text-subtle)", padding: 2, display: "inline-flex" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      )}
    </div>
  );
}
