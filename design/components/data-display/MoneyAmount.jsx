import React from "react";

const SIZES = {
  sm: "var(--text-sm)",
  md: "var(--text-lg)",
  lg: "var(--text-2xl)",
  xl: "var(--text-4xl)",
};

/**
 * Formats and renders a money value the Yomeya way: Latin tabular
 * figures, thousands separators, currency suffix AFTER the number,
 * forced LTR. `tone` applies the strict money semantics.
 */
export function MoneyAmount({
  value,
  tone = "neutral",
  size = "md",
  showSign = false,
  currency = "ج.م",
  weight = 700,
  style = {},
  ...rest
}) {
  const colors = {
    neutral: "var(--text-strong)",
    in: "var(--money-in)",
    out: "var(--money-out)",
    muted: "var(--text-muted)",
    onBrand: "var(--text-on-brand)",
  };
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(/,/g, "")) || 0;
  const formatted = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sign = showSign ? (n >= 0 ? "+ " : "− ") : n < 0 ? "− " : "";

  return (
    <span
      style={{
        fontFamily: "var(--font-number)",
        fontVariantNumeric: "tabular-nums lining-nums",
        fontSize: SIZES[size] || SIZES.md,
        fontWeight: weight,
        color: colors[tone] || colors.neutral,
        direction: "ltr",
        unicodeBidi: "isolate",
        whiteSpace: "nowrap",
        lineHeight: 1.1,
        ...style,
      }}
      {...rest}
    >
      {sign}{formatted}{currency ? <span style={{ fontFamily: "var(--font-ui)", fontSize: "0.62em", fontWeight: 600, marginInlineStart: "0.35em", opacity: 0.85 }}>{currency}</span> : null}
    </span>
  );
}
