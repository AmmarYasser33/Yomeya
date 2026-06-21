import React from "react";
import { MoneyAmount } from "../data-display/MoneyAmount.jsx";

/**
 * The giant total panel — money is the hero, readable from 2 meters.
 * Ink-brand surface, 56px total, with item count and optional discount.
 */
export function TotalPanel({ total = 0, itemCount = 0, discount = 0, style = {} }) {
  return (
    <div
      style={{
        background: "var(--brand)",
        borderRadius: "var(--radius-lg)",
        padding: "20px 26px",
        color: "var(--text-on-brand)",
        boxShadow: "var(--shadow-md)",
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", opacity: 0.82 }}>
          عدد الأصناف: <span style={{ fontFamily: "var(--font-number)", fontWeight: 700 }}>{itemCount}</span>
        </span>
        {discount > 0 && (
          <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", opacity: 0.82 }}>
            خصم: <MoneyAmount value={discount} tone="onBrand" size="sm" weight={700} />
          </span>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xl)", fontWeight: "var(--weight-bold)" }}>الإجمالي</span>
        <MoneyAmount value={total} tone="onBrand" size="xl" weight={800} />
      </div>
    </div>
  );
}
