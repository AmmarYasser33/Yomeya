/* Yomeya primitives — inlined from /components for a self-contained UI kit.
   Regenerate if the source components change. */

// ===== components/buttons/Button.jsx =====

/**
 * Yomeya primary action button.
 * Self-contained: styling references the design-system CSS custom
 * properties via inline styles. Icons are passed as nodes (never
 * icon-only — a label is always required by the brand).
 */
function Button({
  children,
  variant = "primary",
  size = "md",
  icon = null,
  fKey = null,
  fullWidth = false,
  disabled = false,
  type = "button",
  onClick,
  style = {},
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const [active, setActive] = React.useState(false);

  const sizes = {
    sm: { height: "var(--control-sm)", padding: "0 16px", font: "15px", radius: "var(--radius-md)" },
    md: { height: "var(--control-md)", padding: "0 22px", font: "17px", radius: "var(--radius-md)" },
    lg: { height: "var(--control-lg)", padding: "0 28px", font: "19px", radius: "var(--radius-md)" },
  };
  const s = sizes[size] || sizes.md;

  const palettes = {
    primary: { bg: "var(--brand)", bgHover: "var(--brand-hover)", bgActive: "var(--brand-active)", fg: "var(--text-on-brand)", border: "transparent" },
    secondary: { bg: "var(--surface-card)", bgHover: "var(--paper-200)", bgActive: "var(--paper-300)", fg: "var(--text-body)", border: "var(--border-default)" },
    ghost: { bg: "transparent", bgHover: "var(--brand-wash)", bgActive: "var(--brand-tint)", fg: "var(--brand)", border: "transparent" },
    success: { bg: "var(--money-in-solid)", bgHover: "var(--green-700)", bgActive: "var(--green-800)", fg: "#fff", border: "transparent" },
    danger: { bg: "var(--money-out-solid)", bgHover: "var(--red-700)", bgActive: "var(--red-800)", fg: "#fff", border: "transparent" },
  };
  const p = palettes[variant] || palettes.primary;

  const bg = disabled ? "var(--paper-200)" : active ? p.bgActive : hover ? p.bgHover : p.bg;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setActive(false); }}
      onMouseDown={() => setActive(true)}
      onMouseUp={() => setActive(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        width: fullWidth ? "100%" : "auto",
        height: s.height,
        padding: s.padding,
        fontFamily: "var(--font-ui)",
        fontSize: s.font,
        fontWeight: "var(--weight-bold)",
        lineHeight: 1,
        color: disabled ? "var(--text-disabled)" : p.fg,
        background: bg,
        border: `1px solid ${disabled ? "var(--border-subtle)" : p.border}`,
        borderRadius: s.radius,
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard)",
        transform: active && !disabled ? "translateY(1px)" : "none",
        userSelect: "none",
        ...style,
      }}
      {...rest}
    >
      {icon && <span style={{ display: "inline-flex", width: "1.25em", height: "1.25em" }} aria-hidden="true">{icon}</span>}
      <span>{children}</span>
      {fKey && (
        <span
          style={{
            fontFamily: "var(--font-number)",
            fontSize: "0.78em",
            fontWeight: "var(--weight-semibold)",
            direction: "ltr",
            padding: "2px 7px",
            borderRadius: "var(--radius-sm)",
            background: variant === "secondary" || variant === "ghost" ? "var(--paper-200)" : "rgba(255,255,255,0.18)",
            color: "inherit",
            opacity: 0.92,
          }}
        >
          {fKey}
        </span>
      )}
    </button>
  );
}


// ===== components/forms/Input.jsx =====

/**
 * Yomeya text input. Large (48px), warm, with optional leading icon,
 * label, hint and error. Numeric inputs switch to the tabular font.
 */
function Input({
  label,
  hint,
  error,
  icon = null,
  numeric = false,
  suffix = null,
  prominent = false,
  id,
  style = {},
  ...rest
}) {
  const [focus, setFocus] = React.useState(false);
  const inputId = id || React.useId();
  // Resting: borderless on a quiet sunken fill. `prominent` (used by the
  // hero search field) rests on white with a visible hairline instead.
  // The accent border appears on focus (indigo) or error (red).
  const showBorder = focus || !!error;
  const borderColor = error ? "var(--money-out-solid)" : "var(--brand)";
  const restBg = prominent ? "var(--surface-card)" : "var(--surface-sunken)";
  const restBorder = prominent ? "var(--border-default)" : "transparent";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", ...style }}>
      {label && (
        <label htmlFor={inputId} style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: "var(--weight-semibold)", color: "var(--text-body)" }}>
          {label}
        </label>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          height: "var(--control-md)",
          padding: "0 14px",
          background: focus ? "var(--surface-card)" : restBg,
          border: `${showBorder ? "1.5px" : "1px"} solid ${showBorder ? borderColor : restBorder}`,
          borderRadius: "var(--radius-md)",
          boxShadow: "none",
          transition: "border-color var(--duration-fast), background var(--duration-fast)",
        }}
      >
        {icon && <span style={{ display: "inline-flex", width: 22, height: 22, color: "var(--text-subtle)", flex: "none" }} aria-hidden="true">{icon}</span>}
        <input
          id={inputId}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            fontFamily: numeric ? "var(--font-number)" : "var(--font-ui)",
            fontSize: "var(--text-md)",
            fontWeight: "var(--weight-medium)",
            color: "var(--text-strong)",
            direction: numeric ? "ltr" : "rtl",
            textAlign: numeric ? "left" : "right",
            fontVariantNumeric: numeric ? "tabular-nums lining-nums" : "normal",
          }}
          {...rest}
        />
        {suffix && <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)", flex: "none" }}>{suffix}</span>}
      </div>
      {(hint || error) && (
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xs)", color: error ? "var(--money-out)" : "var(--text-subtle)" }}>
          {error || hint}
        </span>
      )}
    </div>
  );
}


// ===== components/forms/SearchBarcodeInput.jsx =====

/**
 * The single combined search + barcode field that anchors the sale
 * screen. One field for both: type to search items by name, or scan a
 * barcode straight into it. Large, prominent, keyboard-focused.
 */
function SearchBarcodeInput({ value, onChange, onSubmit, placeholder, style = {} }) {
  return (
    <div style={{ position: "relative", ...style }}>
      <Input
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
          </svg>
        }
        value={value}
        onChange={onChange}
        prominent
        placeholder={placeholder || "ابحث باسم الصنف أو امسح الباركود…"}
        onKeyDown={(e) => { if (e.key === "Enter" && onSubmit) onSubmit(e.currentTarget.value); }}
        style={{ width: "100%" }}
        aria-label="بحث أو باركود"
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          insetInlineEnd: "14px",
          top: "50%",
          transform: "translateY(-50%)",
          display: "inline-flex",
          color: "var(--text-disabled)",
          pointerEvents: "none",
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14" />
        </svg>
      </span>
    </div>
  );
}


// ===== components/data-display/MoneyAmount.jsx =====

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
function MoneyAmount({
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


// ===== components/data-display/Badge.jsx =====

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
function Badge({ children, tone = "neutral", solid = false, icon = null, style = {}, ...rest }) {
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
function DebtAgeBadge({ days, style = {} }) {
  let tone = "neutral";
  let label = `${days} يوم`;
  if (days > 30) { tone = "danger"; label = `متأخر ${days} يوم`; }
  else if (days > 7) { tone = "warn"; label = `${days} يوم`; }
  return <Badge tone={tone} style={style}>{label}</Badge>;
}


// ===== components/data-display/StatCard.jsx =====

/**
 * Report stat card — a calm white card with a question-style label and
 * one big number. Money values use MoneyAmount; plain numbers/strings
 * render in the tabular font. Optional tone tints the number.
 */
function StatCard({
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


// ===== components/feedback/Toast.jsx =====

const TOAST_TONES = {
  success: { bar: "var(--money-in-solid)", icon: "var(--money-in)", wash: "var(--money-in-wash)" },
  warn: { bar: "var(--warn-solid)", icon: "var(--warn)", wash: "var(--warn-wash)" },
  danger: { bar: "var(--money-out-solid)", icon: "var(--money-out)", wash: "var(--money-out-wash)" },
  info: { bar: "var(--brand)", icon: "var(--brand)", wash: "var(--brand-wash)" },
};

/**
 * Non-blocking toast. Warm card with a leading semantic bar. Used for
 * gentle, reassuring messages — never modal, never alarming.
 */
function Toast({ title, message, tone = "info", icon = null, onClose, action = null, style = {} }) {
  const t = TOAST_TONES[tone] || TOAST_TONES.info;
  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        width: "380px",
        maxWidth: "100%",
        background: "var(--surface-card)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-lg)",
        borderInlineStart: `4px solid ${t.bar}`,
        padding: "14px 16px",
        ...style,
      }}
    >
      <span style={{ display: "inline-flex", width: 24, height: 24, color: t.icon, flex: "none", marginTop: 1 }} aria-hidden="true">
        {icon || (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5h.01" />
          </svg>
        )}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", fontWeight: "var(--weight-bold)", color: "var(--text-strong)" }}>{title}</div>}
        {message && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-muted)", marginTop: title ? 2 : 0, lineHeight: 1.5 }}>{message}</div>}
        {action && <div style={{ marginTop: 10 }}>{action}</div>}
      </div>
      {onClose && (
        <button onClick={onClose} aria-label="إغلاق" style={{ flex: "none", border: "none", background: "transparent", cursor: "pointer", color: "var(--text-subtle)", padding: 2, display: "inline-flex" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      )}
    </div>
  );
}


// ===== components/feedback/EmptyState.jsx =====

/**
 * Empty state — the brand rule: one reassuring sentence + one clear CTA.
 * The icon sits in a calm tinted disc. Day one is the battle.
 */
function EmptyState({ icon = null, title, message, action = null, style = {} }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: "14px",
        padding: "48px 32px",
        ...style,
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 72,
          height: 72,
          borderRadius: "var(--radius-full)",
          background: "var(--brand-wash)",
          color: "var(--brand)",
        }}
        aria-hidden="true"
      >
        <span style={{ width: 34, height: 34, display: "inline-flex" }}>
          {icon || (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" /><path d="M14 3v6h6" />
            </svg>
          )}
        </span>
      </span>
      {title && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xl)", fontWeight: "var(--weight-bold)", color: "var(--text-strong)" }}>{title}</div>}
      {message && <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-muted)", maxWidth: 420, lineHeight: 1.6 }}>{message}</div>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}


// ===== components/feedback/BackupPill.jsx =====

/**
 * Backup status pill — the persistent reassurance element. "✅ آخر نسخة"
 * uses the one sanctioned emoji (a status glyph, not decoration).
 * States: ok (calm green), syncing (amber), stale (red nudge).
 */
function BackupPill({ status = "ok", time = "النهارده 10:42م", style = {} }) {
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


// ===== components/pos/InvoiceTable.jsx =====

const cell = { padding: "0 14px", fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-body)" };
const num = { fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums", direction: "ltr", textAlign: "center" };

/**
 * Dense invoice line table for the sale screen. RTL columns:
 * # · الصنف · الكمية · السعر · الإجمالي. The current row is highlighted
 * with an indigo wash + a leading accent border. Rows are striped.
 */
function InvoiceTable({ rows = [], activeIndex = 0, onRowClick, style = {} }) {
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


// ===== components/pos/TotalPanel.jsx =====

/**
 * The giant total panel — money is the hero, readable from 2 meters.
 * Ink-brand surface, 56px total, with item count and optional discount.
 */
function TotalPanel({ total = 0, itemCount = 0, discount = 0, style = {} }) {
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


// ===== components/pos/QuickGrid.jsx =====

/**
 * Top-12 quick-grid of best-selling item tiles. Each tile is a large
 * tap target showing the item name + price. Auto-sorted by the caller.
 */
function QuickGrid({ items = [], columns = 2, onPick, style = {} }) {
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


// ===== components/pos/VariantPicker.jsx =====

/**
 * Size × color variant grid with per-cell stock counts — for "model"
 * items (e.g. an abaya in sizes/colors). Rows = sizes, columns = colors.
 * Zero-stock cells are dimmed; low stock shows amber. Pick by click.
 */
function VariantPicker({ sizes = [], colors = [], stock = {}, lowAt = 2, onPick, style = {} }) {
  const head = { fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: "var(--weight-bold)", color: "var(--text-muted)", textAlign: "center", padding: "8px 6px" };
  return (
    <div style={{ display: "inline-block", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden", background: "var(--surface-card)", ...style }}>
      <table style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "var(--surface-sunken)" }}>
            <th style={{ ...head, borderInlineEnd: "1px solid var(--border-subtle)" }}>المقاس \ اللون</th>
            {colors.map((c) => (
              <th key={c.name} style={head}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {c.swatch && <span style={{ width: 14, height: 14, borderRadius: "50%", background: c.swatch, border: "1px solid rgba(0,0,0,0.15)" }} />}
                  {c.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes.map((sz) => (
            <tr key={sz}>
              <td style={{ ...head, background: "var(--surface-sunken)", borderInlineEnd: "1px solid var(--border-subtle)", borderTop: "1px solid var(--border-subtle)" }}>{sz}</td>
              {colors.map((c) => {
                const qty = stock[`${sz}|${c.name}`] ?? 0;
                const out = qty <= 0;
                const low = !out && qty <= lowAt;
                return (
                  <td key={c.name} style={{ borderTop: "1px solid var(--border-subtle)", borderInlineStart: "1px solid var(--border-subtle)", padding: 0 }}>
                    <Cell qty={qty} out={out} low={low} onPick={() => !out && onPick && onPick(sz, c.name)} />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cell({ qty, out, low, onPick }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      disabled={out}
      onClick={onPick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 76,
        height: 56,
        border: "none",
        cursor: out ? "not-allowed" : "pointer",
        background: out ? "var(--paper-200)" : low ? "var(--warn-wash)" : hover ? "var(--brand-wash)" : "var(--surface-card)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
      }}
    >
      <span style={{
        fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums",
        fontSize: "var(--text-lg)", fontWeight: 700,
        color: out ? "var(--text-disabled)" : low ? "var(--warn)" : "var(--text-strong)",
      }}>{out ? "—" : qty}</span>
      <span style={{ fontFamily: "var(--font-ui)", fontSize: 11, color: out ? "var(--text-disabled)" : "var(--text-subtle)" }}>
        {out ? "خلص" : "قطعة"}
      </span>
    </button>
  );
}


// ===== components/pos/LedgerCard.jsx =====

/**
 * Customer / supplier ledger card. Shows the relationship in shop
 * language ("ليك عند فلان" / "عليك لفلان"), the balance, a debt-aging
 * badge, and the matching action ("سدّد" / "ادفع له").
 */
function LedgerCard({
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


// ===== components/pos/PaymentModal.jsx =====

/**
 * Cash payment modal — "استلمت كام؟". The owner enters what the customer
 * handed over; the system computes the change ("الباقي"). Quick-amount
 * chips speed up the common cases. Calm, single-purpose, keyboard-friendly.
 */
function PaymentModal({ total = 0, open = true, onConfirm, onClose, style = {} }) {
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


window.YomeyaDesignSystem_0000dd = { Button, Input, SearchBarcodeInput, MoneyAmount, Badge, DebtAgeBadge, StatCard, Toast, EmptyState, BackupPill, InvoiceTable, TotalPanel, QuickGrid, VariantPicker, LedgerCard, PaymentModal };
