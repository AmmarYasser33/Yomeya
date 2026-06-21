import React from "react";

const BADGE_TONES = {
  neutral: { bg: "var(--paper-200)", fg: "var(--text-body)", border: "var(--border-default)" },
  brand: { bg: "var(--brand-tint)", fg: "var(--brand)", border: "var(--indigo-200)" },
  success: { bg: "var(--money-in-tint)", fg: "var(--money-in)", border: "var(--money-in-border)" },
  warn: { bg: "var(--warn-tint)", fg: "var(--warn)", border: "var(--warn-border)" },
  danger: { bg: "var(--money-out-tint)", fg: "var(--money-out)", border: "var(--money-out-border)" },
};

/**
 * Small status pill. Tones map to the strict color semantics.
 * Use `solid` for higher-emphasis (filled) badges.
 */
export function Badge({ children, tone = "neutral", solid = false, icon = null, style = {}, ...rest }) {
  const t = BADGE_TONES[tone] || BADGE_TONES.neutral;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-2xs)",
        fontWeight: "var(--weight-bold)",
        lineHeight: 1,
        padding: "5px 11px",
        borderRadius: "var(--radius-full)",
        background: solid ? t.fg : t.bg,
        color: solid ? "#fff" : t.fg,
        border: `1px solid ${solid ? "transparent" : t.border}`,
        whiteSpace: "nowrap",
        ...style,
      }}
      {...rest}
    >
      {icon && <span style={{ display: "inline-flex", width: 14, height: 14 }} aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

/**
 * Debt-aging badge — given the age in days, picks the right tone & copy.
 * 0-7 calm, 8-30 amber, >30 red (overdue) per the brand rule.
 */
export function DebtAgeBadge({ days, style = {} }) {
  let tone = "neutral";
  let label = `${days} يوم`;
  if (days > 30) { tone = "danger"; label = `متأخر ${days} يوم`; }
  else if (days > 7) { tone = "warn"; label = `${days} يوم`; }
  return <Badge tone={tone} style={style}>{label}</Badge>;
}
