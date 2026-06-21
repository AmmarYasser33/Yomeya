import React from "react";

/**
 * Top-12 quick-grid of best-selling item tiles. Each tile is a large
 * tap target showing the item name + price. Auto-sorted by the caller.
 */
export function QuickGrid({ items = [], columns = 2, onPick, style = {} }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: "10px", ...style }}>
      {items.map((it, i) => (
        <QuickTile key={i} item={it} onPick={onPick} />
      ))}
    </div>
  );
}

function QuickTile({ item, onPick }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      title={item.name}
      onClick={() => onPick && onPick(item)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "stretch",
        textAlign: "start",
        minHeight: "var(--control-xl)",
        minWidth: 0,
        gap: "8px",
        padding: "12px 14px",
        background: hover ? "var(--brand-wash)" : "var(--surface-card)",
        border: `1px solid ${hover ? "var(--indigo-200)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        boxShadow: "var(--shadow-xs)",
        transition: "background var(--duration-fast), border-color var(--duration-fast)",
      }}
    >
      <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {item.name}
      </span>
      <span style={{ fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums", direction: "ltr", textAlign: "right", fontSize: "var(--text-md)", fontWeight: 700, color: "var(--brand)" }}>
        {(item.price || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "0.7em", marginInlineStart: 4, opacity: 0.8 }}>ج.م</span>
      </span>
    </button>
  );
}
