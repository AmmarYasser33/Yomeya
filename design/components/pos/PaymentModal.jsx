import React from "react";
import { MoneyAmount } from "../data-display/MoneyAmount.jsx";
import { Button } from "../buttons/Button.jsx";

/**
 * Cash payment modal — "استلمت كام؟". The owner enters what the customer
 * handed over; the system computes the change ("الباقي"). Quick-amount
 * chips speed up the common cases. Calm, single-purpose, keyboard-friendly.
 */
export function PaymentModal({ total = 0, open = true, onConfirm, onClose, style = {} }) {
  const [received, setReceived] = React.useState("");
  // فاضية = الزبون دفع بالظبط — Enter بتقفل البيعة على طول
  const exact = String(received).trim() === "";
  const r = exact ? total : parseFloat(String(received).replace(/,/g, "")) || 0;
  const change = r - total;
  const enough = r >= total;
  const confirm = () => { if (enough && onConfirm) onConfirm({ received: r, change }); };

  const quick = React.useMemo(() => {
    const opts = new Set([total]);
    [50, 100, 200, 500].forEach((b) => { if (b >= total) opts.add(b); });
    opts.add(Math.ceil(total / 50) * 50);
    return [...opts].filter((v) => v > 0).sort((a, b) => a - b).slice(0, 4);
  }, [total]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed", inset: 0, background: "rgba(28,22,12,0.42)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, ...style,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 460, maxWidth: "92vw", background: "var(--surface-card)",
          borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-modal)", overflow: "hidden",
        }}
      >
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--border-subtle)" }}>
          <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-2xl)", fontWeight: "var(--weight-bold)", color: "var(--text-strong)" }}>استلمت كام؟</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-muted)" }}>المطلوب</span>
            <MoneyAmount value={total} size="md" weight={700} />
          </div>
        </div>

        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            height: 64, padding: "0 18px", background: "var(--surface-raised)",
            border: "1px solid var(--border-default)", borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-inset)",
          }}>
            <span style={{ fontFamily: "var(--font-ui)", color: "var(--text-muted)" }}>المستلم</span>
            <input
              autoFocus
              inputMode="decimal"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") confirm(); }}
              placeholder={total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              style={{
                border: "none", outline: "none", background: "transparent", textAlign: "left", direction: "ltr",
                width: 180, fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums",
                fontSize: "var(--text-2xl)", fontWeight: 800, color: "var(--text-strong)",
              }}
            />
          </div>
          <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xs)", color: "var(--text-subtle)", marginTop: -8 }}>
            سيبها فاضية لو الزبون دفع بالظبط — Enter بتقفل البيعة.
          </span>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {quick.map((v) => (
              <button
                key={v}
                onClick={() => setReceived(String(v))}
                style={{
                  height: 44, border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)",
                  background: "var(--surface-card)", cursor: "pointer",
                  fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums",
                  fontSize: "var(--text-md)", fontWeight: 700, color: "var(--text-body)",
                }}
              >{v.toLocaleString("en-US")}</button>
            ))}
          </div>

          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "14px 18px", borderRadius: "var(--radius-md)",
            background: enough ? "var(--money-in-wash)" : "var(--money-out-wash)",
          }}>
            <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: 700, color: enough ? "var(--money-in)" : "var(--money-out)" }}>
              {exact ? "مظبوط — مفيش باقي" : enough ? "الباقي للزبون" : "ناقص"}
            </span>
            <MoneyAmount value={Math.abs(change)} tone={enough ? "in" : "out"} size="lg" />
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, padding: "0 24px 22px" }}>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>رجوع</Button>
          <Button variant="success" size="lg" fKey="Enter" disabled={!enough} onClick={confirm} style={{ flex: 2 }}>
            تمام البيعة
          </Button>
        </div>
      </div>
    </div>
  );
}
