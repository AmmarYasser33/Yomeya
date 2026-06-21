import React from "react";

/**
 * Backup status pill — the persistent reassurance element. "✅ آخر نسخة"
 * uses the one sanctioned emoji (a status glyph, not decoration).
 * States: ok (calm green), syncing (amber), stale (red nudge).
 */
export function BackupPill({ status = "ok", time = "النهارده 10:42م", style = {} }) {
  const map = {
    ok: { glyph: "✅", label: "آخر نسخة", bg: "var(--money-in-wash)", fg: "var(--money-in)", border: "var(--money-in-border)" },
    syncing: { glyph: "↻", label: "بيتحفظ", bg: "var(--warn-wash)", fg: "var(--warn)", border: "var(--warn-border)" },
    stale: { glyph: "⚠️", label: "محتاج نسخة", bg: "var(--money-out-wash)", fg: "var(--money-out)", border: "var(--money-out-border)" },
  };
  const s = map[status] || map.ok;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "7px 14px",
        borderRadius: "var(--radius-full)",
        background: s.bg,
        border: `1px solid ${s.border}`,
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-sm)",
        fontWeight: "var(--weight-semibold)",
        color: s.fg,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: "1em", lineHeight: 1 }}>{s.glyph}</span>
      <span>{s.label}:</span>
      <span style={{ fontFamily: "var(--font-number)", fontWeight: "var(--weight-medium)", color: "var(--text-body)" }}>{time}</span>
    </span>
  );
}
