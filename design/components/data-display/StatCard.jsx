import React from "react";
import { MoneyAmount } from "./MoneyAmount.jsx";

/**
 * Report stat card — a calm white card with a question-style label and
 * one big number. Money values use MoneyAmount; plain numbers/strings
 * render in the tabular font. Optional tone tints the number.
 */
export function StatCard({
  label,
  value,
  money = false,
  tone = "neutral",
  sub = null,
  icon = null,
  style = {},
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        background: "var(--surface-card)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)",
        padding: "18px 20px",
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        {icon && <span style={{ display: "inline-flex", width: 18, height: 18, color: "var(--text-subtle)" }} aria-hidden="true">{icon}</span>}
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>{label}</span>
      </div>
      {money ? (
        <MoneyAmount value={value} tone={tone} size="lg" />
      ) : (
        <span style={{
          fontFamily: "var(--font-number)",
          fontVariantNumeric: "tabular-nums lining-nums",
          direction: "ltr", textAlign: "right",
          fontSize: "var(--text-2xl)", fontWeight: 700,
          color: tone === "in" ? "var(--money-in)" : tone === "out" ? "var(--money-out)" : "var(--text-strong)",
          lineHeight: 1.1,
        }}>{value}</span>
      )}
      {sub && <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xs)", color: "var(--text-subtle)" }}>{sub}</span>}
    </div>
  );
}
