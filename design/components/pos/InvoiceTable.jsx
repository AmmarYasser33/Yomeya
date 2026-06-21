import React from "react";

const cell = { padding: "0 14px", fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-body)" };
const num = { fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums", direction: "ltr", textAlign: "center" };

/**
 * Dense invoice line table for the sale screen. RTL columns:
 * # · الصنف · الكمية · السعر · الإجمالي. The current row is highlighted
 * with an indigo wash + a leading accent border. Rows are striped.
 */
export function InvoiceTable({ rows = [], activeIndex = 0, onRowClick, style = {} }) {
  const th = { ...cell, fontSize: "var(--text-sm)", fontWeight: "var(--weight-bold)", color: "var(--text-muted)", height: 44, display: "flex", alignItems: "center" };
  return (
    <div style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden", background: "var(--surface-card)", ...style }}>
      {/* header */}
      <div style={{ display: "grid", gridTemplateColumns: "56px 1fr 96px 132px 148px", background: "var(--surface-sunken)", borderBottom: "1px solid var(--border-subtle)" }}>
        <span style={{ ...th, justifyContent: "center" }}>#</span>
        <span style={th}>الصنف</span>
        <span style={{ ...th, justifyContent: "center" }}>الكمية</span>
        <span style={{ ...th, justifyContent: "center" }}>السعر</span>
        <span style={{ ...th, justifyContent: "center" }}>الإجمالي</span>
      </div>
      {/* rows */}
      {rows.map((r, i) => {
        const active = i === activeIndex;
        const lineTotal = (r.qty || 0) * (r.price || 0);
        return (
          <div
            key={i}
            onClick={() => onRowClick && onRowClick(i)}
            style={{
              display: "grid",
              gridTemplateColumns: "56px 1fr 96px 132px 148px",
              alignItems: "center",
              height: 56,
              cursor: onRowClick ? "pointer" : "default",
              background: active ? "var(--row-active)" : i % 2 ? "var(--row-stripe)" : "var(--surface-card)",
              boxShadow: active ? "inset 3px 0 0 0 var(--brand)" : "none",
              borderBottom: i < rows.length - 1 ? "1px solid var(--border-subtle)" : "none",
            }}
          >
            <span style={{ ...cell, ...num, color: "var(--text-subtle)" }}>{i + 1}</span>
            <span style={{ ...cell, fontWeight: active ? "var(--weight-semibold)" : "var(--weight-regular)", color: "var(--text-strong)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {r.name}
              {r.note && <span style={{ fontSize: "var(--text-xs)", color: "var(--text-subtle)", marginInlineStart: 8 }}>{r.note}</span>}
            </span>
            <span style={{ ...cell, ...num, fontWeight: 600 }}>{r.qty}</span>
            <span style={{ ...cell, ...num }}>{(r.price || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
            <span style={{ ...cell, ...num, fontWeight: 700, color: "var(--text-strong)" }}>{lineTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
          </div>
        );
      })}
    </div>
  );
}
