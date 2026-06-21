/* Shared helpers for the Yomeya POS UI kit. Assigned to window so each
   text/babel script can use them. */

// Lucide icon that survives React re-renders.
function Icon({ name, size = 22, color, strokeWidth = 1.9, style = {} }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current && window.lucide) {
      ref.current.innerHTML = "";
      const i = document.createElement("i");
      i.setAttribute("data-lucide", name);
      ref.current.appendChild(i);
      window.lucide.createIcons({ attrs: { width: size, height: size, "stroke-width": strokeWidth } });
    }
  });
  return <span ref={ref} aria-hidden="true" style={{ display: "inline-flex", color, ...style }} />;
}

// Catalog of best-sellers for the quick grid + search.
const YOMEYA_CATALOG = [
  { name: "شاي العروسة 250جم", price: 40 },
  { name: "رز الضحى 1ك", price: 135 },
  { name: "سكر أبيض 1ك", price: 38 },
  { name: "زيت عافية 1ل", price: 72 },
  { name: "مكرونة الملكة 400جم", price: 18 },
  { name: "صابون رابسو", price: 26 },
  { name: "لبن جهينة 1ل", price: 44 },
  { name: "جبنة بيضا 1ك", price: 95 },
  { name: "بيض طبق", price: 165 },
  { name: "دقيق فاخر 1ك", price: 29 },
  { name: "شيبسي كبير", price: 15 },
  { name: "مياه حياة 1.5ل", price: 12 },
];

const NAV_ITEMS = [
  { key: "sale", label: "البيع", icon: "shopping-cart" },
  { key: "inventory", label: "الأصناف والمخزون", icon: "package" },
  { key: "customers", label: "دفتر العملاء", icon: "notebook-tabs" },
  { key: "suppliers", label: "الموردون", icon: "truck" },
  { key: "expenses", label: "المصروفات", icon: "receipt-text" },
  { key: "drawer", label: "الخزنة", icon: "wallet" },
  { key: "close", label: "تقفيل اليومية", icon: "moon", fkey: "F9" },
  { key: "reports", label: "التقارير", icon: "chart-no-axes-column" },
  { key: "settings", label: "الإعدادات", icon: "settings" },
];

// White card panel with optional header row — the kit's standard container.
function Panel({ title, icon, action, children, style = {}, bodyStyle = {} }) {
  return (
    <section style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", display: "flex", flexDirection: "column", minHeight: 0, ...style }}>
      {(title || action) && (
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 18px", borderBottom: "1px solid var(--border-subtle)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: 700, color: "var(--text-strong)" }}>
            {icon && <Icon name={icon} size={20} color="var(--text-muted)" />}
            {title}
          </span>
          {action}
        </header>
      )}
      <div style={{ padding: "16px 18px", flex: 1, minHeight: 0, overflowY: "auto", ...bodyStyle }}>{children}</div>
    </section>
  );
}

// Light data table on the kit grid. cols: [{label, width, align}], rows: array of arrays of nodes.
function Tbl({ cols, rows, activeIndex = -1, onRowClick }) {
  const grid = cols.map((c) => c.width || "1fr").join(" ");
  const cellBase = { padding: "0 12px", display: "flex", alignItems: "center", minWidth: 0, overflow: "hidden" };
  return (
    <div style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
      <div style={{ display: "grid", gridTemplateColumns: grid, background: "var(--surface-sunken)", borderBottom: "1px solid var(--border-subtle)" }}>
        {cols.map((c, i) => (
          <span key={i} style={{ ...cellBase, height: 42, justifyContent: c.align === "center" ? "center" : c.align === "end" ? "flex-end" : "flex-start", fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: 700, color: "var(--text-muted)" }}>{c.label}</span>
        ))}
      </div>
      {rows.map((r, ri) => (
        <div
          key={ri}
          onClick={() => onRowClick && onRowClick(ri)}
          style={{
            display: "grid", gridTemplateColumns: grid, minHeight: 52, cursor: onRowClick ? "pointer" : "default",
            background: ri === activeIndex ? "var(--row-active)" : ri % 2 ? "var(--row-stripe)" : "var(--surface-card)",
            boxShadow: ri === activeIndex ? "inset 3px 0 0 0 var(--brand)" : "none",
            borderBottom: ri < rows.length - 1 ? "1px solid var(--border-subtle)" : "none",
          }}
        >
          {r.map((cell, ci) => (
            <span key={ci} style={{ ...cellBase, justifyContent: cols[ci].align === "center" ? "center" : cols[ci].align === "end" ? "flex-end" : "flex-start", fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-body)" }}>{cell}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

// Plain quantity / count — tabular Latin figures, LTR.
function Num({ children, size = "var(--text-md)", weight = 600, color = "var(--text-strong)" }) {
  return (
    <span style={{ fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums", direction: "ltr", unicodeBidi: "isolate", fontSize: size, fontWeight: weight, color }}>{children}</span>
  );
}

// Modal shell — calm overlay + warm card. Header: icon disc + title (start),
// circular close (end). Body scrolls; footer is separated and holds actions.
function Modal({ open, title, icon, onClose, children, footer, width = 520 }) {
  React.useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === "Escape") { onClose && onClose(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(28,22,12,0.42)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 24 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width, maxWidth: "94vw", maxHeight: "90vh", display: "flex", flexDirection: "column", background: "var(--surface-card)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-modal)", overflow: "hidden" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "18px 22px", borderBottom: "1px solid var(--border-subtle)", flex: "none" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "var(--font-ui)", fontSize: "var(--text-xl)", fontWeight: 800, color: "var(--text-strong)" }}>
            {icon && (
              <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, borderRadius: "var(--radius-md)", background: "var(--brand-tint)", color: "var(--brand)", flex: "none" }}>
                <Icon name={icon} size={20} color="var(--brand)" />
              </span>
            )}
            {title}
          </span>
          <button onClick={onClose} aria-label="إغلاق" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, borderRadius: "var(--radius-full)", border: "none", background: "transparent", cursor: "pointer", color: "var(--text-subtle)", flex: "none", transition: "background var(--duration-fast)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-sunken)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
            <Icon name="x" size={20} color="var(--text-muted)" />
          </button>
        </header>
        <div style={{ padding: "20px 22px", flex: 1, minHeight: 0, overflowY: "auto" }}>{children}</div>
        {footer && <footer style={{ display: "flex", gap: 12, padding: "16px 22px", borderTop: "1px solid var(--border-subtle)", flex: "none" }}>{footer}</footer>}
      </div>
    </div>
  );
}

// ---- Shared form building blocks (consistent rhythm across all modals) ----

// Vertical body wrapper.
function ModalBody({ children, gap = 18, style = {} }) {
  return <div style={{ display: "flex", flexDirection: "column", gap, ...style }}>{children}</div>;
}

// Equal-column grid; bottom-aligns fields so uneven label heights stay tidy.
function FormGrid({ cols = 2, children, style = {} }) {
  return <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 14, alignItems: "end", ...style }}>{children}</div>;
}

// A field that spans the whole grid width.
function FieldFull({ children }) {
  return <div style={{ gridColumn: "1 / -1" }}>{children}</div>;
}

// Standalone label for non-<Input> controls (chip rows, lists).
function FieldLabel({ children, style = {} }) {
  return <span style={{ display: "block", fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: "var(--weight-semibold)", color: "var(--text-body)", marginBottom: 8, ...style }}>{children}</span>;
}

// Selectable chip group. options: string[] | {value,label}[].
function ChipGroup({ options = [], value, onChange, style = {} }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", ...style }}>
      {options.map((o) => {
        const val = typeof o === "object" ? o.value : o;
        const label = typeof o === "object" ? o.label : o;
        const on = val === value;
        return (
          <button key={val} onClick={() => onChange && onChange(val)} style={{
            height: 44, padding: "0 16px", borderRadius: "var(--radius-md)", cursor: "pointer",
            border: `1.5px solid ${on ? "var(--brand)" : "var(--border-default)"}`,
            background: on ? "var(--brand-tint)" : "var(--surface-card)",
            color: on ? "var(--brand)" : "var(--text-body)",
            fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: on ? 700 : 500,
            transition: "background var(--duration-fast), border-color var(--duration-fast)",
          }}>{label}</button>
        );
      })}
    </div>
  );
}

// Colored summary box. tone: info|in|out|warn. `right` = optional trailing node.
function Callout({ tone = "info", icon, children, right, style = {} }) {
  const map = {
    info: { bg: "var(--brand-wash)", fg: "var(--brand)", bd: "var(--indigo-200)" },
    in: { bg: "var(--money-in-wash)", fg: "var(--money-in)", bd: "var(--money-in-border)" },
    out: { bg: "var(--money-out-wash)", fg: "var(--money-out)", bd: "var(--money-out-border)" },
    warn: { bg: "var(--warn-wash)", fg: "var(--warn)", bd: "var(--warn-border)" },
  };
  const c = map[tone] || map.info;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "13px 16px", borderRadius: "var(--radius-md)", background: c.bg, border: `1px solid ${c.bd}`, ...style }}>
      <span style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", fontWeight: 700, color: c.fg, lineHeight: 1.4 }}>
        {icon && <Icon name={icon} size={18} color={c.fg} style={{ flex: "none" }} />}
        {children}
      </span>
      {right}
    </div>
  );
}

// Quiet helper note at the foot of a form.
function ModalNote({ children, style = {} }) {
  return <p style={{ margin: 0, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)", lineHeight: 1.6, ...style }}>{children}</p>;
}

Object.assign(window, { Icon, YOMEYA_CATALOG, NAV_ITEMS, Panel, Tbl, Num, Modal, ModalBody, FormGrid, FieldFull, FieldLabel, ChipGroup, Callout, ModalNote });
