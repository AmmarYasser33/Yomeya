import React from "react";
import { MoneyAmount } from "../data-display/MoneyAmount.jsx";
import { DebtAgeBadge, Badge } from "../data-display/Badge.jsx";
import { Button } from "../buttons/Button.jsx";

/**
 * Customer / supplier ledger card. Shows the relationship in shop
 * language ("ليك عند فلان" / "عليك لفلان"), the balance, a debt-aging
 * badge, and the matching action ("سدّد" / "ادفع له").
 */
export function LedgerCard({
  name,
  balance = 0,
  type = "customer",   // "customer" (ليك) | "supplier" (عليك)
  ageDays = 0,
  phone = null,
  lastNote = null,
  onAction,
  style = {},
}) {
  const isCustomer = type === "customer";
  const relation = isCustomer ? "ليك عند" : "عليك لـ";
  const actionLabel = isCustomer ? "سدّد" : "ادفع له";
  const settled = balance <= 0;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        background: "var(--surface-card)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)",
        padding: "18px 20px",
        width: "100%",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 46, height: 46, borderRadius: "var(--radius-full)",
          background: "var(--brand-tint)", color: "var(--brand)",
          fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: 700, flex: "none",
        }}>
          {String(name || "?").trim().charAt(0)}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: "var(--weight-bold)", color: "var(--text-strong)" }}>{name}</div>
          {phone && <div style={{ fontFamily: "var(--font-number)", direction: "ltr", textAlign: "right", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>{phone}</div>}
        </div>
        {settled
          ? <Badge tone="success">مسدد</Badge>
          : isCustomer && ageDays > 0 ? <DebtAgeBadge days={ageDays} /> : null}
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", paddingTop: 4, borderTop: "1px solid var(--border-subtle)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>{relation} {name}</span>
          <MoneyAmount value={balance} tone={settled ? "in" : "out"} size="lg" />
        </div>
        {!settled && (
          <Button variant={isCustomer ? "success" : "primary"} size="sm" onClick={onAction}>{actionLabel}</Button>
        )}
      </div>
      {lastNote && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xs)", color: "var(--text-subtle)" }}>{lastNote}</div>}
    </div>
  );
}
