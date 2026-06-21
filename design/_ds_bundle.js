/* @ds-bundle: {"format":3,"namespace":"YomeyaDesignSystem_0000dd","components":[{"name":"Button","sourcePath":"components/buttons/Button.jsx"},{"name":"Badge","sourcePath":"components/data-display/Badge.jsx"},{"name":"DebtAgeBadge","sourcePath":"components/data-display/Badge.jsx"},{"name":"MoneyAmount","sourcePath":"components/data-display/MoneyAmount.jsx"},{"name":"StatCard","sourcePath":"components/data-display/StatCard.jsx"},{"name":"BackupPill","sourcePath":"components/feedback/BackupPill.jsx"},{"name":"EmptyState","sourcePath":"components/feedback/EmptyState.jsx"},{"name":"Toast","sourcePath":"components/feedback/Toast.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"SearchBarcodeInput","sourcePath":"components/forms/SearchBarcodeInput.jsx"},{"name":"InvoiceTable","sourcePath":"components/pos/InvoiceTable.jsx"},{"name":"LedgerCard","sourcePath":"components/pos/LedgerCard.jsx"},{"name":"PaymentModal","sourcePath":"components/pos/PaymentModal.jsx"},{"name":"QuickGrid","sourcePath":"components/pos/QuickGrid.jsx"},{"name":"TotalPanel","sourcePath":"components/pos/TotalPanel.jsx"},{"name":"VariantPicker","sourcePath":"components/pos/VariantPicker.jsx"}],"sourceHashes":{"components/buttons/Button.jsx":"a58386e46dae","components/data-display/Badge.jsx":"691b6e5ccb5f","components/data-display/MoneyAmount.jsx":"e5ecfd3b4889","components/data-display/StatCard.jsx":"1d0cc0ac04a5","components/feedback/BackupPill.jsx":"c76ad0da0edf","components/feedback/EmptyState.jsx":"9ca464bdefd4","components/feedback/Toast.jsx":"0a8a5b09e082","components/forms/Input.jsx":"8d51b52aa05d","components/forms/SearchBarcodeInput.jsx":"19dae5fe56dc","components/pos/InvoiceTable.jsx":"1c741a922bbe","components/pos/LedgerCard.jsx":"91aceef748da","components/pos/PaymentModal.jsx":"fb610f3f76ed","components/pos/QuickGrid.jsx":"8fa02724b365","components/pos/TotalPanel.jsx":"13a7b7428f27","components/pos/VariantPicker.jsx":"7249cefc3133","ui_kits/yomeya-pos/CustomersScreen.jsx":"7a7fcca90f98","ui_kits/yomeya-pos/DayCloseScreen.jsx":"df2529d0fd47","ui_kits/yomeya-pos/DrawerScreen.jsx":"cc1fa8a27ffa","ui_kits/yomeya-pos/ExpensesScreen.jsx":"f44157e56b0d","ui_kits/yomeya-pos/FirstRunWizard.jsx":"f980e989a85a","ui_kits/yomeya-pos/InventoryScreen.jsx":"1a0efa871f3a","ui_kits/yomeya-pos/LockScreen.jsx":"24e31e214b49","ui_kits/yomeya-pos/ReportsScreen.jsx":"b84b785da698","ui_kits/yomeya-pos/SaleScreen.jsx":"e17b29fc6783","ui_kits/yomeya-pos/SettingsScreen.jsx":"aa94fbf63c54","ui_kits/yomeya-pos/Sidebar.jsx":"df2696eade20","ui_kits/yomeya-pos/SuppliersScreen.jsx":"572ad3894a9c","ui_kits/yomeya-pos/TopBar.jsx":"94c702e0d104","ui_kits/yomeya-pos/lib.jsx":"72b5b4dc0200","ui_kits/yomeya-pos/shared.jsx":"4d7197f913b9"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.YomeyaDesignSystem_0000dd = window.YomeyaDesignSystem_0000dd || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/buttons/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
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
    sm: {
      height: "var(--control-sm)",
      padding: "0 16px",
      font: "15px",
      radius: "var(--radius-md)"
    },
    md: {
      height: "var(--control-md)",
      padding: "0 22px",
      font: "17px",
      radius: "var(--radius-md)"
    },
    lg: {
      height: "var(--control-lg)",
      padding: "0 28px",
      font: "19px",
      radius: "var(--radius-md)"
    }
  };
  const s = sizes[size] || sizes.md;
  const palettes = {
    primary: {
      bg: "var(--brand)",
      bgHover: "var(--brand-hover)",
      bgActive: "var(--brand-active)",
      fg: "var(--text-on-brand)",
      border: "transparent"
    },
    secondary: {
      bg: "var(--surface-card)",
      bgHover: "var(--paper-200)",
      bgActive: "var(--paper-300)",
      fg: "var(--text-body)",
      border: "var(--border-default)"
    },
    ghost: {
      bg: "transparent",
      bgHover: "var(--brand-wash)",
      bgActive: "var(--brand-tint)",
      fg: "var(--brand)",
      border: "transparent"
    },
    success: {
      bg: "var(--money-in-solid)",
      bgHover: "var(--green-700)",
      bgActive: "var(--green-800)",
      fg: "#fff",
      border: "transparent"
    },
    danger: {
      bg: "var(--money-out-solid)",
      bgHover: "var(--red-700)",
      bgActive: "var(--red-800)",
      fg: "#fff",
      border: "transparent"
    }
  };
  const p = palettes[variant] || palettes.primary;
  const bg = disabled ? "var(--paper-200)" : active ? p.bgActive : hover ? p.bgHover : p.bg;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    disabled: disabled,
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false);
      setActive(false);
    },
    onMouseDown: () => setActive(true),
    onMouseUp: () => setActive(false),
    style: {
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
      ...style
    }
  }, rest), icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: "1.25em",
      height: "1.25em"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("span", null, children), fKey && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontSize: "0.78em",
      fontWeight: "var(--weight-semibold)",
      direction: "ltr",
      padding: "2px 7px",
      borderRadius: "var(--radius-sm)",
      background: variant === "secondary" || variant === "ghost" ? "var(--paper-200)" : "rgba(255,255,255,0.18)",
      color: "inherit",
      opacity: 0.92
    }
  }, fKey));
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/buttons/Button.jsx", error: String((e && e.message) || e) }); }

// components/data-display/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const BADGE_TONES = {
  neutral: {
    bg: "var(--paper-200)",
    fg: "var(--text-body)",
    border: "var(--border-default)"
  },
  brand: {
    bg: "var(--brand-tint)",
    fg: "var(--brand)",
    border: "var(--indigo-200)"
  },
  success: {
    bg: "var(--money-in-tint)",
    fg: "var(--money-in)",
    border: "var(--money-in-border)"
  },
  warn: {
    bg: "var(--warn-tint)",
    fg: "var(--warn)",
    border: "var(--warn-border)"
  },
  danger: {
    bg: "var(--money-out-tint)",
    fg: "var(--money-out)",
    border: "var(--money-out-border)"
  }
};

/**
 * Small status pill. Tones map to the strict color semantics.
 * Use `solid` for higher-emphasis (filled) badges.
 */
function Badge({
  children,
  tone = "neutral",
  solid = false,
  icon = null,
  style = {},
  ...rest
}) {
  const t = BADGE_TONES[tone] || BADGE_TONES.neutral;
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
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
      ...style
    }
  }, rest), icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 14,
      height: 14
    },
    "aria-hidden": "true"
  }, icon), children);
}

/**
 * Debt-aging badge — given the age in days, picks the right tone & copy.
 * 0-7 calm, 8-30 amber, >30 red (overdue) per the brand rule.
 */
function DebtAgeBadge({
  days,
  style = {}
}) {
  let tone = "neutral";
  let label = `${days} يوم`;
  if (days > 30) {
    tone = "danger";
    label = `متأخر ${days} يوم`;
  } else if (days > 7) {
    tone = "warn";
    label = `${days} يوم`;
  }
  return /*#__PURE__*/React.createElement(Badge, {
    tone: tone,
    style: style
  }, label);
}
Object.assign(__ds_scope, { Badge, DebtAgeBadge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data-display/Badge.jsx", error: String((e && e.message) || e) }); }

// components/data-display/MoneyAmount.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const SIZES = {
  sm: "var(--text-sm)",
  md: "var(--text-lg)",
  lg: "var(--text-2xl)",
  xl: "var(--text-4xl)"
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
    onBrand: "var(--text-on-brand)"
  };
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(/,/g, "")) || 0;
  const formatted = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const sign = showSign ? n >= 0 ? "+ " : "− " : n < 0 ? "− " : "";
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: SIZES[size] || SIZES.md,
      fontWeight: weight,
      color: colors[tone] || colors.neutral,
      direction: "ltr",
      unicodeBidi: "isolate",
      whiteSpace: "nowrap",
      lineHeight: 1.1,
      ...style
    }
  }, rest), sign, formatted, currency ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "0.62em",
      fontWeight: 600,
      marginInlineStart: "0.35em",
      opacity: 0.85
    }
  }, currency) : null);
}
Object.assign(__ds_scope, { MoneyAmount });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data-display/MoneyAmount.jsx", error: String((e && e.message) || e) }); }

// components/data-display/StatCard.jsx
try { (() => {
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
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      background: "var(--surface-card)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-sm)",
      padding: "18px 20px",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px"
    }
  }, icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 18,
      height: 18,
      color: "var(--text-subtle)"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)"
    }
  }, label)), money ? /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: value,
    tone: tone,
    size: "lg"
  }) : /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-2xl)",
      fontWeight: 700,
      color: tone === "in" ? "var(--money-in)" : tone === "out" ? "var(--money-out)" : "var(--text-strong)",
      lineHeight: 1.1
    }
  }, value), sub && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)"
    }
  }, sub));
}
Object.assign(__ds_scope, { StatCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data-display/StatCard.jsx", error: String((e && e.message) || e) }); }

// components/feedback/BackupPill.jsx
try { (() => {
/**
 * Backup status pill — the persistent reassurance element. "✅ آخر نسخة"
 * uses the one sanctioned emoji (a status glyph, not decoration).
 * States: ok (calm green), syncing (amber), stale (red nudge).
 */
function BackupPill({
  status = "ok",
  time = "النهارده 10:42م",
  style = {}
}) {
  const map = {
    ok: {
      glyph: "✅",
      label: "آخر نسخة",
      bg: "var(--money-in-wash)",
      fg: "var(--money-in)",
      border: "var(--money-in-border)"
    },
    syncing: {
      glyph: "↻",
      label: "بيتحفظ",
      bg: "var(--warn-wash)",
      fg: "var(--warn)",
      border: "var(--warn-border)"
    },
    stale: {
      glyph: "⚠️",
      label: "محتاج نسخة",
      bg: "var(--money-out-wash)",
      fg: "var(--money-out)",
      border: "var(--money-out-border)"
    }
  };
  const s = map[status] || map.ok;
  return /*#__PURE__*/React.createElement("span", {
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      fontSize: "1em",
      lineHeight: 1
    }
  }, s.glyph), /*#__PURE__*/React.createElement("span", null, s.label, ":"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontWeight: "var(--weight-medium)",
      color: "var(--text-body)"
    }
  }, time));
}
Object.assign(__ds_scope, { BackupPill });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/BackupPill.jsx", error: String((e && e.message) || e) }); }

// components/feedback/EmptyState.jsx
try { (() => {
/**
 * Empty state — the brand rule: one reassuring sentence + one clear CTA.
 * The icon sits in a calm tinted disc. Day one is the battle.
 */
function EmptyState({
  icon = null,
  title,
  message,
  action = null,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center",
      gap: "14px",
      padding: "48px 32px",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 72,
      height: 72,
      borderRadius: "var(--radius-full)",
      background: "var(--brand-wash)",
      color: "var(--brand)"
    },
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 34,
      height: 34,
      display: "inline-flex"
    }
  }, icon || /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 3v6h6"
  })))), title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, title), message && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-muted)",
      maxWidth: 420,
      lineHeight: 1.6
    }
  }, message), action && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, action));
}
Object.assign(__ds_scope, { EmptyState });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/EmptyState.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Toast.jsx
try { (() => {
const TOAST_TONES = {
  success: {
    bar: "var(--money-in-solid)",
    icon: "var(--money-in)",
    wash: "var(--money-in-wash)"
  },
  warn: {
    bar: "var(--warn-solid)",
    icon: "var(--warn)",
    wash: "var(--warn-wash)"
  },
  danger: {
    bar: "var(--money-out-solid)",
    icon: "var(--money-out)",
    wash: "var(--money-out-wash)"
  },
  info: {
    bar: "var(--brand)",
    icon: "var(--brand)",
    wash: "var(--brand-wash)"
  }
};

/**
 * Non-blocking toast. Warm card with a leading semantic bar. Used for
 * gentle, reassuring messages — never modal, never alarming.
 */
function Toast({
  title,
  message,
  tone = "info",
  icon = null,
  onClose,
  action = null,
  style = {}
}) {
  const t = TOAST_TONES[tone] || TOAST_TONES.info;
  return /*#__PURE__*/React.createElement("div", {
    role: "status",
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 24,
      height: 24,
      color: t.icon,
      flex: "none",
      marginTop: 1
    },
    "aria-hidden": "true"
  }, icon || /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 8v5M12 16.5h.01"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, title), message && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)",
      marginTop: title ? 2 : 0,
      lineHeight: 1.5
    }
  }, message), action && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, action)), onClose && /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    "aria-label": "\u0625\u063A\u0644\u0627\u0642",
    style: {
      flex: "none",
      border: "none",
      background: "transparent",
      cursor: "pointer",
      color: "var(--text-subtle)",
      padding: 2,
      display: "inline-flex"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M18 6 6 18M6 6l12 12"
  }))));
}
Object.assign(__ds_scope, { Toast });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Toast.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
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
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("label", {
    htmlFor: inputId,
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-body)"
    }
  }, label), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      height: "var(--control-md)",
      padding: "0 14px",
      background: focus ? "var(--surface-card)" : restBg,
      border: `${showBorder ? "1.5px" : "1px"} solid ${showBorder ? borderColor : restBorder}`,
      borderRadius: "var(--radius-md)",
      boxShadow: "none",
      transition: "border-color var(--duration-fast), background var(--duration-fast)"
    }
  }, icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 22,
      height: 22,
      color: "var(--text-subtle)",
      flex: "none"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("input", _extends({
    id: inputId,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: {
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
      fontVariantNumeric: numeric ? "tabular-nums lining-nums" : "normal"
    }
  }, rest)), suffix && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)",
      flex: "none"
    }
  }, suffix)), (hint || error) && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: error ? "var(--money-out)" : "var(--text-subtle)"
    }
  }, error || hint));
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/SearchBarcodeInput.jsx
try { (() => {
/**
 * The single combined search + barcode field that anchors the sale
 * screen. One field for both: type to search items by name, or scan a
 * barcode straight into it. Large, prominent, keyboard-focused.
 */
function SearchBarcodeInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      ...style
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Input, {
    icon: /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "11",
      cy: "11",
      r: "7"
    }), /*#__PURE__*/React.createElement("path", {
      d: "m21 21-4.3-4.3"
    })),
    value: value,
    onChange: onChange,
    prominent: true,
    placeholder: placeholder || "ابحث باسم الصنف أو امسح الباركود…",
    onKeyDown: e => {
      if (e.key === "Enter" && onSubmit) onSubmit(e.currentTarget.value);
    },
    style: {
      width: "100%"
    },
    "aria-label": "\u0628\u062D\u062B \u0623\u0648 \u0628\u0627\u0631\u0643\u0648\u062F"
  }), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: "absolute",
      insetInlineEnd: "14px",
      top: "50%",
      transform: "translateY(-50%)",
      display: "inline-flex",
      color: "var(--text-disabled)",
      pointerEvents: "none"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "22",
    height: "22",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14"
  }))));
}
Object.assign(__ds_scope, { SearchBarcodeInput });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/SearchBarcodeInput.jsx", error: String((e && e.message) || e) }); }

// components/pos/InvoiceTable.jsx
try { (() => {
const cell = {
  padding: "0 14px",
  fontFamily: "var(--font-ui)",
  fontSize: "var(--text-md)",
  color: "var(--text-body)"
};
const num = {
  fontFamily: "var(--font-number)",
  fontVariantNumeric: "tabular-nums lining-nums",
  direction: "ltr",
  textAlign: "center"
};

/**
 * Dense invoice line table for the sale screen. RTL columns:
 * # · الصنف · الكمية · السعر · الإجمالي. The current row is highlighted
 * with an indigo wash + a leading accent border. Rows are striped.
 */
function InvoiceTable({
  rows = [],
  activeIndex = 0,
  onRowClick,
  style = {}
}) {
  const th = {
    ...cell,
    fontSize: "var(--text-sm)",
    fontWeight: "var(--weight-bold)",
    color: "var(--text-muted)",
    height: 44,
    display: "flex",
    alignItems: "center"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)",
      overflow: "hidden",
      background: "var(--surface-card)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "56px 1fr 96px 132px 148px",
      background: "var(--surface-sunken)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "#"), /*#__PURE__*/React.createElement("span", {
    style: th
  }, "\u0627\u0644\u0635\u0646\u0641"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0643\u0645\u064A\u0629"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0633\u0639\u0631"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A")), rows.map((r, i) => {
    const active = i === activeIndex;
    const lineTotal = (r.qty || 0) * (r.price || 0);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      onClick: () => onRowClick && onRowClick(i),
      style: {
        display: "grid",
        gridTemplateColumns: "56px 1fr 96px 132px 148px",
        alignItems: "center",
        height: 56,
        cursor: onRowClick ? "pointer" : "default",
        background: active ? "var(--row-active)" : i % 2 ? "var(--row-stripe)" : "var(--surface-card)",
        boxShadow: active ? "inset 3px 0 0 0 var(--brand)" : "none",
        borderBottom: i < rows.length - 1 ? "1px solid var(--border-subtle)" : "none"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        color: "var(--text-subtle)"
      }
    }, i + 1), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        fontWeight: active ? "var(--weight-semibold)" : "var(--weight-regular)",
        color: "var(--text-strong)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      }
    }, r.name, r.note && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "var(--text-xs)",
        color: "var(--text-subtle)",
        marginInlineStart: 8
      }
    }, r.note)), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        fontWeight: 600
      }
    }, r.qty), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num
      }
    }, (r.price || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        fontWeight: 700,
        color: "var(--text-strong)"
      }
    }, lineTotal.toLocaleString("en-US", {
      minimumFractionDigits: 2
    })));
  }));
}
Object.assign(__ds_scope, { InvoiceTable });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/InvoiceTable.jsx", error: String((e && e.message) || e) }); }

// components/pos/LedgerCard.jsx
try { (() => {
/**
 * Customer / supplier ledger card. Shows the relationship in shop
 * language ("ليك عند فلان" / "عليك لفلان"), the balance, a debt-aging
 * badge, and the matching action ("سدّد" / "ادفع له").
 */
function LedgerCard({
  name,
  balance = 0,
  type = "customer",
  // "customer" (ليك) | "supplier" (عليك)
  ageDays = 0,
  phone = null,
  lastNote = null,
  onAction,
  style = {}
}) {
  const isCustomer = type === "customer";
  const relation = isCustomer ? "ليك عند" : "عليك لـ";
  const actionLabel = isCustomer ? "سدّد" : "ادفع له";
  const settled = balance <= 0;
  return /*#__PURE__*/React.createElement("div", {
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "12px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 46,
      height: 46,
      borderRadius: "var(--radius-full)",
      background: "var(--brand-tint)",
      color: "var(--brand)",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      flex: "none"
    }
  }, String(name || "?").trim().charAt(0)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, name), phone && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-number)",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, phone)), settled ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "success"
  }, "\u0645\u0633\u062F\u062F") : isCustomer && ageDays > 0 ? /*#__PURE__*/React.createElement(__ds_scope.DebtAgeBadge, {
    days: ageDays
  }) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      paddingTop: 4,
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)"
    }
  }, relation, " ", name), /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: balance,
    tone: settled ? "in" : "out",
    size: "lg"
  })), !settled && /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: isCustomer ? "success" : "primary",
    size: "sm",
    onClick: onAction
  }, actionLabel)), lastNote && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)"
    }
  }, lastNote));
}
Object.assign(__ds_scope, { LedgerCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/LedgerCard.jsx", error: String((e && e.message) || e) }); }

// components/pos/PaymentModal.jsx
try { (() => {
/**
 * Cash payment modal — "استلمت كام؟". The owner enters what the customer
 * handed over; the system computes the change ("الباقي"). Quick-amount
 * chips speed up the common cases. Calm, single-purpose, keyboard-friendly.
 */
function PaymentModal({
  total = 0,
  open = true,
  onConfirm,
  onClose,
  style = {}
}) {
  const [received, setReceived] = React.useState("");
  // فاضية = الزبون دفع بالظبط — Enter بتقفل البيعة على طول
  const exact = String(received).trim() === "";
  const r = exact ? total : parseFloat(String(received).replace(/,/g, "")) || 0;
  const change = r - total;
  const enough = r >= total;
  const confirm = () => {
    if (enough && onConfirm) onConfirm({
      received: r,
      change
    });
  };
  const quick = React.useMemo(() => {
    const opts = new Set([total]);
    [50, 100, 200, 500].forEach(b => {
      if (b >= total) opts.add(b);
    });
    opts.add(Math.ceil(total / 50) * 50);
    return [...opts].filter(v => v > 0).sort((a, b) => a - b).slice(0, 4);
  }, [total]);
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    role: "dialog",
    "aria-modal": "true",
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(28,22,12,0.42)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      ...style
    },
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width: 460,
      maxWidth: "92vw",
      background: "var(--surface-card)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-modal)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 24px 16px",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-2xl)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, "\u0627\u0633\u062A\u0644\u0645\u062A \u0643\u0627\u0645\u061F"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u0645\u0637\u0644\u0648\u0628"), /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: total,
    size: "md",
    weight: 700
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 24px",
      display: "flex",
      flexDirection: "column",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      height: 64,
      padding: "0 18px",
      background: "var(--surface-raised)",
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-md)",
      boxShadow: "var(--shadow-inset)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u0645\u0633\u062A\u0644\u0645"), /*#__PURE__*/React.createElement("input", {
    autoFocus: true,
    inputMode: "decimal",
    value: received,
    onChange: e => setReceived(e.target.value),
    onKeyDown: e => {
      if (e.key === "Enter") confirm();
    },
    placeholder: total.toLocaleString("en-US", {
      minimumFractionDigits: 2
    }),
    style: {
      border: "none",
      outline: "none",
      background: "transparent",
      textAlign: "left",
      direction: "ltr",
      width: 180,
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-2xl)",
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)",
      marginTop: -8
    }
  }, "\u0633\u064A\u0628\u0647\u0627 \u0641\u0627\u0636\u064A\u0629 \u0644\u0648 \u0627\u0644\u0632\u0628\u0648\u0646 \u062F\u0641\u0639 \u0628\u0627\u0644\u0638\u0628\u0637 \u2014 Enter \u0628\u062A\u0642\u0641\u0644 \u0627\u0644\u0628\u064A\u0639\u0629."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap: 8
    }
  }, quick.map(v => /*#__PURE__*/React.createElement("button", {
    key: v,
    onClick: () => setReceived(String(v)),
    style: {
      height: 44,
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-sm)",
      background: "var(--surface-card)",
      cursor: "pointer",
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      color: "var(--text-body)"
    }
  }, v.toLocaleString("en-US")))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "14px 18px",
      borderRadius: "var(--radius-md)",
      background: enough ? "var(--money-in-wash)" : "var(--money-out-wash)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: enough ? "var(--money-in)" : "var(--money-out)"
    }
  }, exact ? "مظبوط — مفيش باقي" : enough ? "الباقي للزبون" : "ناقص"), /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: Math.abs(change),
    tone: enough ? "in" : "out",
    size: "lg"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      padding: "0 24px 22px"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "secondary",
    size: "lg",
    onClick: onClose,
    style: {
      flex: 1
    }
  }, "\u0631\u062C\u0648\u0639"), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "success",
    size: "lg",
    fKey: "Enter",
    disabled: !enough,
    onClick: confirm,
    style: {
      flex: 2
    }
  }, "\u062A\u0645\u0627\u0645 \u0627\u0644\u0628\u064A\u0639\u0629"))));
}
Object.assign(__ds_scope, { PaymentModal });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/PaymentModal.jsx", error: String((e && e.message) || e) }); }

// components/pos/QuickGrid.jsx
try { (() => {
/**
 * Top-12 quick-grid of best-selling item tiles. Each tile is a large
 * tap target showing the item name + price. Auto-sorted by the caller.
 */
function QuickGrid({
  items = [],
  columns = 2,
  onPick,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gap: "10px",
      ...style
    }
  }, items.map((it, i) => /*#__PURE__*/React.createElement(QuickTile, {
    key: i,
    item: it,
    onPick: onPick
  })));
}
function QuickTile({
  item,
  onPick
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    title: item.name,
    onClick: () => onPick && onPick(item),
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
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
      transition: "background var(--duration-fast), border-color var(--duration-fast)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)",
      lineHeight: 1.3,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, item.name), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      color: "var(--brand)"
    }
  }, (item.price || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "0.7em",
      marginInlineStart: 4,
      opacity: 0.8
    }
  }, "\u062C.\u0645")));
}
Object.assign(__ds_scope, { QuickGrid });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/QuickGrid.jsx", error: String((e && e.message) || e) }); }

// components/pos/TotalPanel.jsx
try { (() => {
/**
 * The giant total panel — money is the hero, readable from 2 meters.
 * Ink-brand surface, 56px total, with item count and optional discount.
 */
function TotalPanel({
  total = 0,
  itemCount = 0,
  discount = 0,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--brand)",
      borderRadius: "var(--radius-lg)",
      padding: "20px 26px",
      color: "var(--text-on-brand)",
      boxShadow: "var(--shadow-md)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      opacity: 0.82
    }
  }, "\u0639\u062F\u062F \u0627\u0644\u0623\u0635\u0646\u0627\u0641: ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontWeight: 700
    }
  }, itemCount)), discount > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      opacity: 0.82
    }
  }, "\u062E\u0635\u0645: ", /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: discount,
    tone: "onBrand",
    size: "sm",
    weight: 700
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-end"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: "var(--weight-bold)"
    }
  }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A"), /*#__PURE__*/React.createElement(__ds_scope.MoneyAmount, {
    value: total,
    tone: "onBrand",
    size: "xl",
    weight: 800
  })));
}
Object.assign(__ds_scope, { TotalPanel });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/TotalPanel.jsx", error: String((e && e.message) || e) }); }

// components/pos/VariantPicker.jsx
try { (() => {
/**
 * Size × color variant grid with per-cell stock counts — for "model"
 * items (e.g. an abaya in sizes/colors). Rows = sizes, columns = colors.
 * Zero-stock cells are dimmed; low stock shows amber. Pick by click.
 */
function VariantPicker({
  sizes = [],
  colors = [],
  stock = {},
  lowAt = 2,
  onPick,
  style = {}
}) {
  const head = {
    fontFamily: "var(--font-ui)",
    fontSize: "var(--text-sm)",
    fontWeight: "var(--weight-bold)",
    color: "var(--text-muted)",
    textAlign: "center",
    padding: "8px 6px"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "inline-block",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)",
      overflow: "hidden",
      background: "var(--surface-card)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      borderCollapse: "collapse"
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: "var(--surface-sunken)"
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      ...head,
      borderInlineEnd: "1px solid var(--border-subtle)"
    }
  }, "\u0627\u0644\u0645\u0642\u0627\u0633 \\ \u0627\u0644\u0644\u0648\u0646"), colors.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.name,
    style: head
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6
    }
  }, c.swatch && /*#__PURE__*/React.createElement("span", {
    style: {
      width: 14,
      height: 14,
      borderRadius: "50%",
      background: c.swatch,
      border: "1px solid rgba(0,0,0,0.15)"
    }
  }), c.name))))), /*#__PURE__*/React.createElement("tbody", null, sizes.map(sz => /*#__PURE__*/React.createElement("tr", {
    key: sz
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      ...head,
      background: "var(--surface-sunken)",
      borderInlineEnd: "1px solid var(--border-subtle)",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, sz), colors.map(c => {
    const qty = stock[`${sz}|${c.name}`] ?? 0;
    const out = qty <= 0;
    const low = !out && qty <= lowAt;
    return /*#__PURE__*/React.createElement("td", {
      key: c.name,
      style: {
        borderTop: "1px solid var(--border-subtle)",
        borderInlineStart: "1px solid var(--border-subtle)",
        padding: 0
      }
    }, /*#__PURE__*/React.createElement(Cell, {
      qty: qty,
      out: out,
      low: low,
      onPick: () => !out && onPick && onPick(sz, c.name)
    }));
  }))))));
}
function Cell({
  qty,
  out,
  low,
  onPick
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    disabled: out,
    onClick: onPick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      width: 76,
      height: 56,
      border: "none",
      cursor: out ? "not-allowed" : "pointer",
      background: out ? "var(--paper-200)" : low ? "var(--warn-wash)" : hover ? "var(--brand-wash)" : "var(--surface-card)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: out ? "var(--text-disabled)" : low ? "var(--warn)" : "var(--text-strong)"
    }
  }, out ? "—" : qty), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 11,
      color: out ? "var(--text-disabled)" : "var(--text-subtle)"
    }
  }, out ? "خلص" : "قطعة"));
}
Object.assign(__ds_scope, { VariantPicker });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/pos/VariantPicker.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/CustomersScreen.jsx
try { (() => {
/* دفتر العملاء — "مين واخد مني كام ومن امتى؟"
   Balances sorted largest-first, a card per customer, and the selected
   customer's full statement. "سدّد" settles and writes a green line. */
function CustomersScreen() {
  const {
    LedgerCard,
    StatCard,
    Button,
    MoneyAmount,
    Badge,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [customers, setCustomers] = React.useState([{
    name: "الحاج سامي",
    phone: "0100 123 4567",
    balance: 450,
    age: 34,
    history: [{
      when: "6 مايو",
      what: "بيع آجل — أدوات مطبخ",
      dir: "out",
      amt: 320
    }, {
      when: "21 مايو",
      what: "بيع آجل — طقم شاي",
      dir: "out",
      amt: 230
    }, {
      when: "28 مايو",
      what: "سداد جزئي",
      dir: "in",
      amt: 100
    }]
  }, {
    name: "أم محمد",
    phone: "0111 555 2390",
    balance: 275,
    age: 12,
    history: [{
      when: "25 مايو",
      what: "بيع آجل — مفرش سفرة",
      dir: "out",
      amt: 275
    }]
  }, {
    name: "أسطى رمضان",
    phone: "0122 808 4411",
    balance: 90,
    age: 4,
    history: [{
      when: "5 يونيو",
      what: "بيع آجل — خرطوم 10م",
      dir: "out",
      amt: 90
    }]
  }, {
    name: "مدام نجوى",
    phone: "0109 332 7180",
    balance: 0,
    age: 0,
    history: [{
      when: "12 مايو",
      what: "بيع آجل — صينية تيفال",
      dir: "out",
      amt: 210
    }, {
      when: "30 مايو",
      what: "سداد كامل",
      dir: "in",
      amt: 210
    }]
  }]);
  const [sel, setSel] = React.useState(0);
  const [toast, setToast] = React.useState(null);
  const [adding, setAdding] = React.useState(false);
  const sorted = [...customers].sort((a, b) => b.balance - a.balance);
  const cur = sorted[sel] || sorted[0];
  const totalOwed = customers.reduce((s, c) => s + c.balance, 0);
  const settle = name => {
    setCustomers(prev => prev.map(c => c.name === name ? {
      ...c,
      balance: 0,
      age: 0,
      history: [...c.history, {
        when: "النهارده",
        what: "سداد كامل",
        dir: "in",
        amt: c.balance
      }]
    } : c));
    setToast({
      title: "تم التحصيل",
      message: `اتسجل السداد، والفلوس دخلت الخزنة.`
    });
    clearTimeout(settle._t);
    settle._t = setTimeout(() => setToast(null), 3000);
  };
  let running = 0;
  const stmtRows = cur.history.map(h => {
    running += h.dir === "out" ? h.amt : -h.amt;
    return [/*#__PURE__*/React.createElement("span", {
      style: {
        color: "var(--text-subtle)",
        fontSize: "var(--text-sm)"
      }
    }, h.when), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: h.dir === "out" ? "notebook-pen" : "hand-coins",
      size: 18,
      color: h.dir === "out" ? "var(--money-out)" : "var(--money-in)"
    }), h.what), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: h.amt,
      tone: h.dir === "out" ? "out" : "in",
      size: "sm",
      showSign: h.dir === "in"
    }), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: running,
      size: "sm",
      weight: 700,
      tone: running > 0 ? "out" : "neutral"
    })];
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "380px 1fr",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0644\u064A\u0643 \u0639\u0646\u062F \u0627\u0644\u0646\u0627\u0633 \u0643\u0644\u0647\u0645",
    value: totalOwed,
    money: true,
    tone: totalOwed ? "out" : "in",
    sub: "\u0645\u0631\u062A\u0651\u0628\u064A\u0646 \u0628\u0627\u0644\u0623\u0643\u0628\u0631"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowY: "auto",
      display: "flex",
      flexDirection: "column",
      gap: 10,
      paddingInlineEnd: 4
    }
  }, sorted.map((c, i) => /*#__PURE__*/React.createElement("div", {
    key: c.name,
    onClick: () => setSel(i),
    style: {
      cursor: "pointer",
      outline: i === sel ? "2px solid var(--brand)" : "none",
      outlineOffset: 2,
      borderRadius: "var(--radius-lg)"
    }
  }, /*#__PURE__*/React.createElement(LedgerCard, {
    name: c.name,
    balance: c.balance,
    type: "customer",
    ageDays: c.age,
    phone: c.phone,
    onAction: () => settle(c.name)
  })))), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "user-plus",
      size: 20
    }),
    onClick: () => setAdding(true)
  }, "\u0639\u0645\u064A\u0644 \u062C\u062F\u064A\u062F")), /*#__PURE__*/React.createElement(Panel, {
    title: `كشف حساب — ${cur.name}`,
    icon: "notebook-tabs",
    action: cur.balance > 0 && cur.age > 30 ? /*#__PURE__*/React.createElement(Badge, {
      tone: "danger"
    }, "\u062F\u064A\u0646 \u0642\u062F\u064A\u0645 \u2014 \u062D\u0635\u0651\u0644\u0647 \u0627\u0644\u0623\u0648\u0644") : null
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "التاريخ",
      width: "110px"
    }, {
      label: "الحركة",
      width: "1fr"
    }, {
      label: "المبلغ",
      width: "150px",
      align: "center"
    }, {
      label: "ليك عنده",
      width: "150px",
      align: "center"
    }],
    rows: stmtRows
  }), stmtRows.length === 0 && /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 14,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-muted)",
      textAlign: "center",
      padding: "18px 0"
    }
  }, "\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u062D\u0631\u0643\u0627\u062A \u2014 \u0623\u0648\u0644 \u0628\u064A\u0639 \u0622\u062C\u0644 \u0647\u064A\u062A\u0633\u062C\u0644 \u0647\u0646\u0627."), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 14,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0627 \u0628\u062A\u062A\u0639\u062F\u0644\u0634 \u2014 \u0623\u064A \u062A\u0635\u062D\u064A\u062D \u0628\u064A\u062A\u0633\u062C\u0644 \u0643\u062D\u0631\u0643\u0629 \u062C\u062F\u064A\u062F\u0629\u060C \u0632\u064A \u0627\u0644\u062F\u0641\u062A\u0631 \u0628\u0627\u0644\u0638\u0628\u0637.")), /*#__PURE__*/React.createElement(NewPersonModal, {
    open: adding,
    kind: "customer",
    onClose: () => setAdding(false),
    onSave: ({
      name,
      phone
    }) => {
      setCustomers(prev => [...prev, {
        name,
        phone,
        balance: 0,
        age: 0,
        history: []
      }]);
      setAdding(false);
      setToast({
        title: "اتسجل في الدفتر",
        message: `«${name}» بقى له صفحة — أول بيع آجل هيتسجل عليها.`
      });
      clearTimeout(settle._t);
      settle._t = setTimeout(() => setToast(null), 3000);
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "success",
    title: toast.title,
    message: toast.message,
    onClose: () => setToast(null)
  })));
}

/* عميل / مورد جديد — الاسم بس الإجباري؛ التليفون اختياري. */
function NewPersonModal({
  open,
  kind = "customer",
  onClose,
  onSave
}) {
  const {
    Input,
    Button
  } = window.YomeyaDesignSystem_0000dd;
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const isCustomer = kind === "customer";
  const save = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      phone: phone.trim() || null
    });
    setName("");
    setPhone("");
  };
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: isCustomer ? "عميل جديد" : "مورد جديد",
    icon: isCustomer ? "user-plus" : "truck",
    width: 480,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: onClose,
      style: {
        flex: 1
      }
    }, "\u0625\u0644\u063A\u0627\u0621"), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      disabled: !name.trim(),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "check",
        size: 20
      }),
      onClick: save,
      style: {
        flex: 2
      }
    }, isCustomer ? "سجّل العميل" : "سجّل المورد"))
  }, /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0627\u0633\u0645",
    placeholder: isCustomer ? "الحاج سامي" : "مخزن النور للجملة",
    value: name,
    onChange: e => setName(e.target.value),
    autoFocus: true
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    numeric: true,
    placeholder: "0100 000 0000",
    value: phone,
    onChange: e => setPhone(e.target.value)
  }), /*#__PURE__*/React.createElement(ModalNote, null, isCustomer ? "الرصيد بيبدأ صفر — وبيتحرك مع أول بيع آجل أو سداد." : "أول فاتورة شراء على الحساب هتفتح رصيده.")));
}
Object.assign(window, {
  CustomersScreen,
  NewPersonModal
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/CustomersScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/DayCloseScreen.jsx
try { (() => {
/* تقفيل اليومية — "اليوم ده طلع إيه؟"
   The closing ritual: 3 steps, under 5 minutes, ends with the day's
   answer and an automatic backup. Differences recorded بلا لوم. */
function DayCloseScreen() {
  const {
    Button,
    Input,
    MoneyAmount,
    StatCard,
    Badge,
    BackupPill
  } = window.YomeyaDesignSystem_0000dd;
  const expected = 3240;
  const [step, setStep] = React.useState(0);
  const [counted, setCounted] = React.useState("");
  const [reason, setReason] = React.useState("");
  const c = parseFloat(String(counted).replace(/,/g, "")) || 0;
  const diff = c - expected;
  const matched = c > 0 && Math.abs(diff) < 0.005;
  const stepMeta = [{
    n: 1,
    t: "المتوقع في الدرج"
  }, {
    n: 2,
    t: "عدّ الفلوس"
  }, {
    n: 3,
    t: "ملخص اليوم"
  }];
  const numCell = (v, tone) => /*#__PURE__*/React.createElement(MoneyAmount, {
    value: v,
    size: "md",
    tone: tone,
    weight: 700
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      boxSizing: "border-box",
      padding: 24,
      display: "flex",
      flexDirection: "column",
      gap: 18,
      alignItems: "center",
      overflowY: "auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 14,
      marginTop: 4
    }
  }, stepMeta.map((s, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: s.n
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 9
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 38,
      height: 38,
      borderRadius: "50%",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: i < step ? "var(--money-in-solid)" : i === step ? "var(--brand)" : "var(--paper-200)",
      color: i <= step ? "#fff" : "var(--text-subtle)",
      fontFamily: "var(--font-number)",
      fontWeight: 800,
      fontSize: 17
    }
  }, i < step ? "✓" : s.n), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: i === step ? 800 : 500,
      fontSize: "var(--text-md)",
      whiteSpace: "nowrap",
      color: i === step ? "var(--text-strong)" : "var(--text-subtle)"
    }
  }, s.t)), i < 2 && /*#__PURE__*/React.createElement("span", {
    style: {
      width: 56,
      height: 2,
      background: i < step ? "var(--money-in-solid)" : "var(--paper-300)",
      borderRadius: 2
    }
  })))), step === 0 && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0646\u0638\u0627\u0645 \u062D\u0633\u0628\u0647\u0627 \u0644\u0648\u062D\u062F\u0647",
    icon: "calculator",
    style: {
      width: 620
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 0
    }
  }, [["رصيد أول اليوم (مرحّل)", 7527, "neutral"], ["+ بيع كاش وتحصيل ديون", 423, "in"], ["− مشتريات ومصروفات وسحب", -4710, "out"]].map(([label, v, tone], i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "13px 4px",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-body)"
    }
  }, label), numCell(v, tone))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "16px 4px 6px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  }, "\u0627\u0644\u0645\u0641\u0631\u0648\u0636 \u0641\u064A \u0627\u0644\u062F\u0631\u062C \u062F\u0644\u0648\u0642\u062A\u064A"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: expected,
    size: "lg",
    weight: 800
  }))), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    size: "lg",
    fullWidth: true,
    style: {
      marginTop: 18
    },
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "banknote",
      size: 22
    }),
    onClick: () => setStep(1)
  }, "\u0639\u062F\u0651\u064A\u062A \u0627\u0644\u0641\u0644\u0648\u0633 \u2014 \u0623\u0643\u062A\u0628 \u0627\u0644\u0645\u0639\u062F\u0648\u062F")), step === 1 && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0639\u062F\u0651 \u0627\u0644\u0644\u064A \u0641\u064A \u0627\u0644\u062F\u0631\u062C \u0648\u0627\u0643\u062A\u0628\u0647",
    icon: "banknote",
    style: {
      width: 620
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      height: 86,
      padding: "0 22px",
      background: "var(--surface-raised)",
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-md)",
      boxShadow: "var(--shadow-inset)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u0645\u0639\u062F\u0648\u062F"), /*#__PURE__*/React.createElement("input", {
    autoFocus: true,
    inputMode: "decimal",
    value: counted,
    onChange: e => setCounted(e.target.value),
    placeholder: "0.00",
    style: {
      border: "none",
      outline: "none",
      background: "transparent",
      direction: "ltr",
      textAlign: "left",
      width: 260,
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: 52,
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "14px 18px",
      borderRadius: "var(--radius-md)",
      background: c === 0 ? "var(--surface-sunken)" : matched ? "var(--money-in-wash)" : diff < 0 ? "var(--money-out-wash)" : "var(--warn-wash)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: c === 0 ? "var(--text-muted)" : matched ? "var(--money-in)" : diff < 0 ? "var(--money-out)" : "var(--warn)"
    }
  }, c === 0 ? "الفرق" : matched ? "مطابق — تمام التمام" : diff < 0 ? "عجز" : "زيادة"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: Math.abs(diff),
    size: "lg",
    tone: c === 0 ? "muted" : matched ? "in" : diff < 0 ? "out" : "neutral"
  })), c > 0 && !matched && /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0633\u0628\u0628 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A \u2014 \u0645\u0646 \u063A\u064A\u0631 \u0644\u0648\u0645)",
    placeholder: "\u0645\u062B\u0644\u064B\u0627: \u0641\u0643\u0651\u0629 \u0645\u0634 \u0645\u062D\u0633\u0648\u0628\u0629\u2026",
    value: reason,
    onChange: e => setReason(e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "lg",
    onClick: () => setStep(0),
    style: {
      flex: 1
    }
  }, "\u0631\u062C\u0648\u0639"), /*#__PURE__*/React.createElement(Button, {
    variant: "success",
    size: "lg",
    fKey: "F9",
    disabled: c <= 0,
    onClick: () => setStep(2),
    style: {
      flex: 2
    }
  }, "\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062A\u0642\u0641\u064A\u0644\u0629")))), step === 2 && /*#__PURE__*/React.createElement("div", {
    style: {
      width: 760,
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "success",
    solid: true
  }, "\u0627\u062A\u0642\u0641\u0644\u062A \u064A\u0648\u0645\u064A\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647"), /*#__PURE__*/React.createElement(BackupPill, {
    status: "ok",
    time: "\u0627\u062A\u0639\u0645\u0644\u062A \u0645\u0639 \u0627\u0644\u062A\u0642\u0641\u064A\u0644\u0629 10:58\u0645"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1fr",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0628\u0639\u062A \u0628\u0643\u0627\u0645 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647\u061F",
    value: 4830,
    money: true,
    tone: "in",
    sub: "38 \u0641\u0627\u062A\u0648\u0631\u0629"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0631\u0628\u062D \u0627\u0644\u0628\u0636\u0627\u0639\u0629",
    value: 1140,
    money: true,
    tone: "in",
    sub: "\u0628\u0639\u062F \u062A\u0645\u0646 \u0627\u0644\u0628\u0636\u0627\u0639\u0629"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0627\u0644\u0635\u0627\u0641\u064A \u0628\u0639\u062F \u0627\u0644\u0645\u0635\u0627\u0631\u064A\u0641",
    value: 610,
    money: true,
    tone: "in",
    sub: "\u0648\u0627\u0644\u0633\u062D\u0628 \u0627\u0644\u0634\u062E\u0635\u064A 300 \u0633\u0637\u0631 \u0644\u0648\u062D\u062F\u0647"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1fr",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0645\u0635\u0631\u0648\u0641\u0627\u062A \u0627\u0644\u064A\u0648\u0645",
    value: 530,
    money: true,
    tone: "neutral"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u062F\u064A\u0648\u0646 \u062C\u062F\u064A\u062F\u0629 (\u0622\u062C\u0644)",
    value: 365,
    money: true,
    tone: "neutral",
    sub: "\u0639\u0644\u0649 \u062F\u0641\u062A\u0631 \u0627\u0644\u0639\u0645\u0644\u0627\u0621"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: matched ? "الدرج مطابق" : diff < 0 ? "عجز اتسجل كتسوية" : "زيادة اتسجلت كتسوية",
    value: Math.abs(diff),
    money: true,
    tone: matched ? "in" : "out",
    sub: reason || "من غير لوم — النمط بيبان مع الوقت"
  })), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    size: "lg",
    fullWidth: true,
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "sunrise",
      size: 22
    }),
    onClick: () => {
      setStep(0);
      setCounted("");
      setReason("");
    }
  }, "\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u062A\u0631\u062D\u0651\u0644 \u2014 \u0627\u0628\u062F\u0623 \u064A\u0648\u0645 \u062C\u062F\u064A\u062F")));
}
Object.assign(window, {
  DayCloseScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/DayCloseScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/DrawerScreen.jsx
try { (() => {
/* الخزنة — "الفلوس جت منين وراحت فين؟"
   The source of truth: every pound has a line and a reason.
   Running balance per line; deposit & owner's-draw are explicit actions. */
function DrawerScreen() {
  const {
    StatCard,
    Button,
    MoneyAmount,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [toast, setToast] = React.useState(null);
  const [cashModal, setCashModal] = React.useState(null); // "in" | "out" | null

  const [moves, setMoves] = React.useState([{
    when: "10:42م",
    what: "بيع كاش — فاتورة #311",
    icon: "shopping-cart",
    dir: "in",
    amt: 235
  }, {
    when: "9:58م",
    what: "بيع كاش — فاتورة #310",
    icon: "shopping-cart",
    dir: "in",
    amt: 88
  }, {
    when: "8:15م",
    what: "سحب شخصي — مصروف البيت",
    icon: "house",
    dir: "out",
    amt: 300
  }, {
    when: "6:40م",
    what: "دفعة لمورد — مخزن النور",
    icon: "truck",
    dir: "out",
    amt: 2000
  }, {
    when: "1:15م",
    what: "مصروف — كهربا (فاتورة مايو)",
    icon: "zap",
    dir: "out",
    amt: 410
  }, {
    when: "12:05م",
    what: "تحصيل من عميل — الحاج سامي",
    icon: "hand-coins",
    dir: "in",
    amt: 100
  }, {
    when: "11:20ص",
    what: "شراء بضاعة كاش — فاتورة #144",
    icon: "package-plus",
    dir: "out",
    amt: 2000
  }, {
    when: "10:00ص",
    what: "رصيد أول اليوم (مرحّل)",
    icon: "sunrise",
    dir: "in",
    amt: 7527
  }]);

  // running balance computed oldest→newest, displayed newest-first
  const oldestFirst = [...moves].reverse();
  let bal = 0;
  const withBal = oldestFirst.map(m => {
    bal += m.dir === "in" ? m.amt : -m.amt;
    return {
      ...m,
      bal
    };
  }).reverse();
  const inToday = moves.filter(m => m.dir === "in" && !m.what.includes("مرحّل")).reduce((s, m) => s + m.amt, 0);
  const outToday = moves.filter(m => m.dir === "out").reduce((s, m) => s + m.amt, 0);
  const act = msg => {
    setToast(msg);
    clearTimeout(act._t);
    act._t = setTimeout(() => setToast(null), 2800);
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1fr auto",
      gap: 14,
      alignItems: "stretch"
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0641\u064A \u0627\u0644\u062F\u0631\u062C \u062F\u0644\u0648\u0642\u062A\u064A",
    value: withBal[0].bal,
    money: true,
    tone: "in"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u062F\u062E\u0644 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647",
    value: inToday,
    money: true,
    tone: "in"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u062E\u0631\u062C \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647",
    value: outToday,
    money: true,
    tone: "neutral"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "banknote-arrow-down",
      size: 20
    }),
    onClick: () => setCashModal("in")
  }, "\u062D\u0637\u064A\u062A \u0641\u0644\u0648\u0633 \u0641\u064A \u0627\u0644\u062F\u0631\u062C"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "house",
      size: 20
    }),
    onClick: () => setCashModal("out")
  }, "\u0633\u062D\u0628 \u0634\u062E\u0635\u064A"))), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0643\u0634\u0641 \u062D\u0631\u0643\u0629 \u0627\u0644\u064A\u0648\u0645",
    icon: "wallet",
    style: {
      flex: 1
    },
    bodyStyle: {
      padding: 0
    }
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "الوقت",
      width: "110px"
    }, {
      label: "الحركة — كل سطر له سبب",
      width: "1fr"
    }, {
      label: "داخل",
      width: "150px",
      align: "center"
    }, {
      label: "خارج",
      width: "150px",
      align: "center"
    }, {
      label: "الرصيد بعدها",
      width: "170px",
      align: "center"
    }],
    rows: withBal.map(m => [/*#__PURE__*/React.createElement(Num, {
      color: "var(--text-subtle)",
      weight: 500,
      size: "var(--text-sm)"
    }, m.when), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 9
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: m.icon,
      size: 18,
      color: m.dir === "in" ? "var(--money-in)" : "var(--money-out)"
    }), m.what), m.dir === "in" ? /*#__PURE__*/React.createElement(MoneyAmount, {
      value: m.amt,
      tone: "in",
      size: "sm",
      showSign: true
    }) : /*#__PURE__*/React.createElement("span", {
      style: {
        color: "var(--text-disabled)"
      }
    }, "\u2014"), m.dir === "out" ? /*#__PURE__*/React.createElement(MoneyAmount, {
      value: -m.amt,
      tone: "out",
      size: "sm",
      showSign: true
    }) : /*#__PURE__*/React.createElement("span", {
      style: {
        color: "var(--text-disabled)"
      }
    }, "\u2014"), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: m.bal,
      size: "sm",
      weight: 700
    })])
  })), /*#__PURE__*/React.createElement(CashMoveModal, {
    open: !!cashModal,
    kind: cashModal || "in",
    onClose: () => setCashModal(null),
    onSave: ({
      amt,
      note
    }) => {
      const isIn = cashModal === "in";
      setMoves(prev => [{
        when: "دلوقتي",
        what: isIn ? note ? `إيداع — ${note}` : "إيداع — حطيت فلوس في الدرج" : note ? `سحب شخصي — ${note}` : "سحب شخصي",
        icon: isIn ? "banknote-arrow-down" : "house",
        dir: isIn ? "in" : "out",
        amt
      }, ...prev]);
      setCashModal(null);
      act({
        title: "اتسجلت الحركة",
        message: isIn ? "الفلوس دخلت الدرج بسببها ووقتها." : "اتسجل لوحده عشان حسابات المحل تفضل صح — من غير لوم."
      });
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "info",
    title: toast.title,
    message: toast.message,
    onClose: () => setToast(null)
  })));
}

/* إيداع / سحب شخصي — مبلغ + سبب اختياري؛ كل سطر له سبب. */
function CashMoveModal({
  open,
  kind = "in",
  onClose,
  onSave
}) {
  const {
    Input,
    Button,
    MoneyAmount
  } = window.YomeyaDesignSystem_0000dd;
  const [amt, setAmt] = React.useState("");
  const [note, setNote] = React.useState("");
  const n = parseFloat(String(amt).replace(/,/g, "")) || 0;
  const isIn = kind === "in";
  const save = () => {
    if (!n) return;
    onSave({
      amt: n,
      note: note.trim()
    });
    setAmt("");
    setNote("");
  };
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: isIn ? "حطيت فلوس في الدرج" : "سحب شخصي",
    icon: isIn ? "banknote-arrow-down" : "house",
    width: 480,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: onClose,
      style: {
        flex: 1
      }
    }, "\u0625\u0644\u063A\u0627\u0621"), /*#__PURE__*/React.createElement(Button, {
      variant: isIn ? "success" : "primary",
      size: "lg",
      disabled: !n,
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "check",
        size: 20
      }),
      onClick: save,
      style: {
        flex: 2
      }
    }, isIn ? "سجّل الإيداع" : "سجّل السحب"))
  }, /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0645\u0628\u0644\u063A",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: amt,
    onChange: e => setAmt(e.target.value),
    autoFocus: true
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0633\u0628\u0628 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    placeholder: isIn ? "فكّة الصبح من البيت…" : "مصروف البيت…",
    value: note,
    onChange: e => setNote(e.target.value)
  }), n > 0 && /*#__PURE__*/React.createElement(Callout, {
    tone: isIn ? "in" : "out",
    right: /*#__PURE__*/React.createElement(MoneyAmount, {
      value: isIn ? n : -n,
      tone: isIn ? "in" : "out",
      size: "md",
      showSign: true
    })
  }, isIn ? "هيدخل الدرج" : "هيخرج من الدرج"), !isIn && /*#__PURE__*/React.createElement(ModalNote, null, "\u0627\u0644\u0633\u062D\u0628 \u0627\u0644\u0634\u062E\u0635\u064A \u0633\u0637\u0631 \u0644\u0648\u062D\u062F\u0647 \u2014 \u0645\u0634 \u0645\u0635\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0645\u062D\u0644\u060C \u0648\u0645\u0646 \u063A\u064A\u0631 \u0644\u0648\u0645.")));
}
Object.assign(window, {
  DrawerScreen,
  CashMoveModal
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/DrawerScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/ExpensesScreen.jsx
try { (() => {
/* المصروفات — "صرفت إيه على المحل؟"
   Quick entry: amount + category, one tap. Today's list with total.
   "سحب شخصي" is deliberately NOT here — it's its own drawer action. */
function ExpensesScreen() {
  const {
    Input,
    Button,
    StatCard,
    MoneyAmount,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const CATS = [{
    key: "إيجار",
    icon: "home"
  }, {
    key: "كهربا",
    icon: "zap"
  }, {
    key: "أجور",
    icon: "hand-coins"
  }, {
    key: "نقل",
    icon: "truck"
  }, {
    key: "أخرى",
    icon: "circle-ellipsis"
  }];
  const [list, setList] = React.useState([{
    cat: "كهربا",
    note: "فاتورة شهر مايو",
    amt: 410,
    when: "النهارده 1:15م"
  }, {
    cat: "نقل",
    note: "مشوار بضاعة من العتبة",
    amt: 120,
    when: "النهارده 9:30ص"
  }]);
  const [amt, setAmt] = React.useState("");
  const [note, setNote] = React.useState("");
  const [cat, setCat] = React.useState("كهربا");
  const [toast, setToast] = React.useState(null);
  const add = () => {
    const v = parseFloat(String(amt).replace(/,/g, ""));
    if (!v) return;
    setList(prev => [{
      cat,
      note: note || cat,
      amt: v,
      when: "النهارده دلوقتي"
    }, ...prev]);
    setAmt("");
    setNote("");
    setToast(true);
    clearTimeout(add._t);
    add._t = setTimeout(() => setToast(null), 2600);
  };
  const today = list.reduce((s, e) => s + e.amt, 0);
  const entered = parseFloat(String(amt).replace(/,/g, "")) || 0;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "380px 1fr",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    title: "\u0633\u062C\u0651\u0644 \u0645\u0635\u0631\u0648\u0641",
    icon: "receipt-text"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0645\u0628\u0644\u063A",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: amt,
    onChange: e => setAmt(e.target.value)
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: 600,
      color: "var(--text-body)",
      marginBottom: 8
    }
  }, "\u0639\u0644\u0649 \u0625\u064A\u0647\u061F"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, CATS.map(c => {
    const on = c.key === cat;
    return /*#__PURE__*/React.createElement("button", {
      key: c.key,
      onClick: () => setCat(c.key),
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        height: 42,
        padding: "0 14px",
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        border: `1px solid ${on ? "var(--brand)" : "var(--border-default)"}`,
        background: on ? "var(--brand-tint)" : "var(--surface-card)",
        color: on ? "var(--brand)" : "var(--text-body)",
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-sm)",
        fontWeight: on ? 700 : 500
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: c.icon,
      size: 17,
      color: on ? "var(--brand)" : "var(--text-subtle)"
    }), c.key);
  }))), /*#__PURE__*/React.createElement(Input, {
    label: "\u0645\u0644\u0627\u062D\u0638\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    placeholder: "\u0641\u0627\u062A\u0648\u0631\u0629 \u0634\u0647\u0631 \u0645\u0627\u064A\u0648\u2026",
    value: note,
    onChange: e => setNote(e.target.value)
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    fullWidth: true,
    disabled: !entered,
    onClick: add,
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 20
    })
  }, "\u0633\u062C\u0651\u0644 \u0627\u0644\u0645\u0635\u0631\u0648\u0641"))), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0645\u0635\u0631\u0648\u0641\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647",
    value: today,
    money: true,
    tone: "neutral",
    sub: "\u0628\u062A\u062A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u062E\u0632\u0646\u0629 \u0623\u0648\u0644 \u0628\u0623\u0648\u0644"
  })), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0645\u0635\u0631\u0648\u0641\u0627\u062A \u0627\u0644\u064A\u0648\u0645",
    icon: "list"
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "الوقت",
      width: "150px"
    }, {
      label: "التصنيف",
      width: "130px"
    }, {
      label: "البيان",
      width: "1fr"
    }, {
      label: "المبلغ",
      width: "150px",
      align: "center"
    }],
    rows: list.map(e => [/*#__PURE__*/React.createElement("span", {
      style: {
        color: "var(--text-subtle)",
        fontSize: "var(--text-sm)"
      }
    }, e.when), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 7,
        fontWeight: 600,
        color: "var(--text-strong)"
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: (CATS.find(c => c.key === e.cat) || CATS[4]).icon,
      size: 17,
      color: "var(--text-subtle)"
    }), e.cat), /*#__PURE__*/React.createElement("span", null, e.note), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: e.amt,
      tone: "out",
      size: "sm",
      showSign: false
    })])
  })), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "success",
    title: "\u0627\u062A\u0633\u062C\u0644 \u0627\u0644\u0645\u0635\u0631\u0648\u0641",
    message: "\u0627\u062A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u062E\u0632\u0646\u0629 \u0648\u0647\u064A\u0638\u0647\u0631 \u0641\u064A \u062A\u0642\u0641\u064A\u0644\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647.",
    onClose: () => setToast(null)
  })));
}
Object.assign(window, {
  ExpensesScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/ExpensesScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/FirstRunWizard.jsx
try { (() => {
/* معالج أول مرة — 4 خطوات وتبدأ الشغل: المحل ← الخزنة ← الأصناف ← النسخ.
   كل خطوة سؤال واحد، ومفيش حاجة إجبارية غير اسم المحل. */
function FirstRunWizard({
  open,
  onClose,
  onFinish
}) {
  const {
    Input,
    Button,
    Badge,
    MoneyAmount
  } = window.YomeyaDesignSystem_0000dd;
  const [step, setStep] = React.useState(0);
  const [shop, setShop] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [opening, setOpening] = React.useState("");
  const [list, setList] = React.useState([]);
  const [iName, setIName] = React.useState("");
  const [iPrice, setIPrice] = React.useState("");
  const [usb, setUsb] = React.useState(true);
  const [drive, setDrive] = React.useState(false);
  const n = v => parseFloat(String(v).replace(/,/g, "")) || 0;
  const STEPS = ["المحل", "الخزنة", "الأصناف", "النسخ الاحتياطي"];
  const addItem = () => {
    if (!iName.trim() || !n(iPrice)) return;
    setList(prev => [...prev, {
      name: iName.trim(),
      price: n(iPrice)
    }]);
    setIName("");
    setIPrice("");
  };
  const lbl = {
    fontFamily: "var(--font-ui)",
    fontSize: "var(--text-md)",
    color: "var(--text-muted)",
    lineHeight: 1.65
  };
  const noteStyle = {
    fontFamily: "var(--font-ui)",
    fontSize: "var(--text-sm)",
    color: "var(--text-subtle)",
    lineHeight: 1.65
  };
  const backupRow = (icon, title, sub, control) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      padding: "13px 4px",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 20,
    color: "var(--text-muted)"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 700,
      color: "var(--text-strong)"
    }
  }, title), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 13,
      color: "var(--text-subtle)"
    }
  }, sub))), control);
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: "\u0623\u0647\u0644\u064B\u0627 \u0628\u064A\u0643 \u0641\u064A \u064A\u0648\u0645\u064A\u0629 \u2014 4 \u062E\u0637\u0648\u0627\u062A \u0648\u062A\u0628\u062F\u0623",
    icon: "wand-sparkles",
    width: 660,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, step > 0 && /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: () => setStep(step - 1),
      style: {
        flex: 1
      }
    }, "\u0631\u062C\u0648\u0639"), step < 3 && /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      disabled: step === 0 && !shop.trim(),
      onClick: () => setStep(step + 1),
      style: {
        flex: 2
      }
    }, "\u0627\u0644\u062A\u0627\u0644\u064A"), step === 3 && /*#__PURE__*/React.createElement(Button, {
      variant: "success",
      size: "lg",
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "check",
        size: 20
      }),
      onClick: () => onFinish && onFinish(),
      style: {
        flex: 2
      }
    }, "\u0627\u0628\u062F\u0623 \u0627\u0644\u0634\u063A\u0644"))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      marginBottom: 18
    }
  }, STEPS.map((s, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: s
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 7
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 30,
      height: 30,
      borderRadius: "50%",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flex: "none",
      background: i < step ? "var(--money-in-solid)" : i === step ? "var(--brand)" : "var(--paper-200)",
      color: i <= step ? "#fff" : "var(--text-subtle)",
      fontFamily: "var(--font-number)",
      fontWeight: 800,
      fontSize: 14
    }
  }, i < step ? "✓" : i + 1), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: i === step ? 800 : 500,
      color: i === step ? "var(--text-strong)" : "var(--text-subtle)",
      whiteSpace: "nowrap"
    }
  }, s)), i < 3 && /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      height: 2,
      background: i < step ? "var(--money-in-solid)" : "var(--paper-300)",
      borderRadius: 2
    }
  })))), step === 0 && /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement("p", {
    style: lbl
  }, "\u0642\u0648\u0644 \u0644\u0646\u0627 \u0639\u0646 \u0645\u062D\u0644\u0643 \u2014 \u0627\u0644\u0627\u0633\u0645 \u062F\u0647 \u0627\u0644\u0644\u064A \u0647\u064A\u062A\u0637\u0628\u0639 \u0639\u0644\u0649 \u0627\u0644\u0625\u064A\u0635\u0627\u0644."), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062D\u0644",
    placeholder: "\u0645\u062D\u0644 \u0627\u0644\u062D\u0627\u062C \u0633\u0627\u0645\u064A \u0644\u0644\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0645\u0646\u0632\u0644\u064A\u0629",
    value: shop,
    onChange: e => setShop(e.target.value),
    autoFocus: true
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    numeric: true,
    placeholder: "0100 000 0000",
    value: phone,
    onChange: e => setPhone(e.target.value)
  })), step === 1 && /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement("p", {
    style: lbl
  }, "\u0639\u062F\u0651 \u0627\u0644\u0644\u064A \u0641\u064A \u0627\u0644\u062F\u0631\u062C \u062F\u0644\u0648\u0642\u062A\u064A \u0648\u0627\u0643\u062A\u0628\u0647 \u2014 \u062F\u0647 \u0631\u0635\u064A\u062F \u0627\u0644\u0628\u062F\u0627\u064A\u0629."), /*#__PURE__*/React.createElement(Input, {
    label: "\u0643\u0627\u0645 \u0641\u064A \u0627\u0644\u062F\u0631\u062C \u062F\u0644\u0648\u0642\u062A\u064A\u061F",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: opening,
    onChange: e => setOpening(e.target.value),
    autoFocus: true
  }), /*#__PURE__*/React.createElement(ModalNote, null, "\u0645\u0634 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0645\u0638\u0628\u0648\u0637 \u0644\u0644\u0642\u0631\u0634 \u2014 \u062A\u0642\u062F\u0631 \u062A\u0638\u0628\u0637\u0647 \u0641\u064A \u0623\u0648\u0644 \u062A\u0642\u0641\u064A\u0644\u0629\u060C \u0645\u0646 \u063A\u064A\u0631 \u0644\u0648\u0645.")), step === 2 && /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement("p", {
    style: lbl
  }, "\u0633\u062C\u0651\u0644 \u0643\u0627\u0645 \u0635\u0646\u0641 \u0645\u0646 \u0623\u0643\u062A\u0631 \u0627\u0644\u0644\u064A \u0628\u064A\u062A\u0628\u0627\u0639 \u0639\u0646\u062F\u0643 \u2014 \u0648\u0633\u064A\u0628 \u0627\u0644\u0628\u0627\u0642\u064A \u0644\u0628\u0639\u062F\u064A\u0646."), /*#__PURE__*/React.createElement(FormGrid, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641",
    placeholder: "\u0634\u0627\u064A \u0627\u0644\u0639\u0631\u0648\u0633\u0629 250\u062C\u0645",
    value: iName,
    onChange: e => setIName(e.target.value),
    onKeyDown: e => e.key === "Enter" && addItem()
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0633\u0639\u0631 \u0627\u0644\u0628\u064A\u0639",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: iPrice,
    onChange: e => setIPrice(e.target.value),
    onKeyDown: e => e.key === "Enter" && addItem()
  })), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    fullWidth: true,
    onClick: addItem,
    disabled: !iName.trim() || !n(iPrice),
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "plus",
      size: 18
    })
  }, "\u0632\u0648\u0651\u062F \u0627\u0644\u0635\u0646\u0641"), list.length > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, list.map((it, i) => /*#__PURE__*/React.createElement(Badge, {
    key: i,
    tone: "brand"
  }, it.name, " \u2014 ", it.price.toLocaleString("en-US"), " \u062C.\u0645"))), /*#__PURE__*/React.createElement(ModalNote, null, "\u0645\u0634 \u0634\u0631\u0637 \u062F\u0644\u0648\u0642\u062A\u064A \u062E\u0627\u0644\u0635 \u2014 \u062A\u0642\u062F\u0631 \u062A\u0628\u064A\u0639 \xAB\u0628\u064A\u0639 \u0633\u0631\u064A\u0639\xBB \u0645\u0646 \u063A\u064A\u0631 \u0623\u0635\u0646\u0627\u0641\u060C \u0648\u0627\u0644\u0646\u0638\u0627\u0645 \u0628\u064A\u0642\u062A\u0631\u062D \u0639\u0644\u064A\u0643 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0644\u064A \u0628\u064A\u062A\u0643\u0631\u0631.")), step === 3 && /*#__PURE__*/React.createElement(ModalBody, {
    gap: 4
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      ...lbl,
      marginBottom: 8
    }
  }, "\u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0628\u062A\u062A\u062D\u0641\u0638 \u0641\u064A 3 \u0646\u0633\u062E \u2014 \u0627\u062A\u0646\u064A\u0646 \u0645\u0646\u0647\u0645 \u0628\u0631\u0647 \u0627\u0644\u062C\u0647\u0627\u0632."), backupRow("hard-drive", "على نفس الجهاز", "مع كل تقفيلة + كل ساعة", /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "\u0634\u063A\u0627\u0644 \u062F\u0627\u064A\u0645\u064B\u0627")), backupRow("usb", "فلاشة USB", "سيب فلاشة مخصوصة في الجهاز", usb ? /*#__PURE__*/React.createElement(Button, {
    variant: "success",
    size: "sm",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 16
    }),
    onClick: () => setUsb(false)
  }, "\u0645\u0641\u0639\u0651\u0644\u0629") : /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "sm",
    onClick: () => setUsb(true)
  }, "\u0641\u0639\u0651\u0644\u0647\u0627")), backupRow("cloud", "Google Drive", "أول ما النت يرجع بيلحق لوحده", drive ? /*#__PURE__*/React.createElement(Button, {
    variant: "success",
    size: "sm",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 16
    }),
    onClick: () => setDrive(false)
  }, "\u0645\u0641\u0639\u0651\u0644") : /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "sm",
    onClick: () => setDrive(true)
  }, "\u0641\u0639\u0651\u0644\u0647")), /*#__PURE__*/React.createElement(ModalNote, {
    style: {
      marginTop: 10
    }
  }, "\u0646\u0635\u064A\u062D\u0629 \u0645\u0646 \u0627\u0644\u0642\u0644\u0628: \u062E\u0644\u064A \u0646\u0633\u062E\u0629 \u0628\u0631\u0647 \u0627\u0644\u062C\u0647\u0627\u0632 \u2014 \u0627\u0644\u0628\u0627\u0643 \u0623\u0628 \u0627\u0644\u0644\u064A \u0645\u0627 \u0627\u062A\u062C\u0631\u0628\u0634 \u0645\u0634 \u0628\u0627\u0643 \u0623\u0628.")));
}
Object.assign(window, {
  FirstRunWizard
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/FirstRunWizard.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/InventoryScreen.jsx
try { (() => {
/* الأصناف والمخزون — "عندي إيه، بكام، وفاضل كام؟"
   Items table: qty, buy/sell price, reorder level, stock badges.
   The abaya is a "model" row that expands to its size×color grid. */
function InventoryScreen() {
  const {
    Input,
    Button,
    Badge,
    VariantPicker,
    MoneyAmount,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [q, setQ] = React.useState("");
  const [openModel, setOpenModel] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [items, setItems] = React.useState([{
    name: "شاي العروسة 250جم",
    qty: 46,
    buy: 33,
    sell: 40,
    min: 12
  }, {
    name: "رز الضحى 1ك",
    qty: 9,
    buy: 118,
    sell: 135,
    min: 10
  }, {
    name: "عباية كلاسيك",
    model: true,
    qty: 29,
    buy: 380,
    sell: 520,
    min: 6
  }, {
    name: "زيت عافية 1ل",
    qty: 0,
    buy: 64,
    sell: 72,
    min: 8
  }, {
    name: "سكر أبيض 1ك",
    qty: -2,
    buy: 34,
    sell: 38,
    min: 15
  }, {
    name: "لبن جهينة 1ل",
    qty: 31,
    buy: 38,
    sell: 44,
    min: 10
  }]);
  const visible = items.filter(it => it.name.includes(q.trim()));
  const lows = items.filter(it => it.qty <= it.min).length;
  const stockBadge = it => {
    if (it.qty < 0) return /*#__PURE__*/React.createElement(Badge, {
      tone: "warn"
    }, "\u0633\u0627\u0644\u0628 \u2014 \u0641\u064A \u0641\u0627\u062A\u0648\u0631\u0629 \u0644\u0633\u0647 \u0645\u0627 \u062F\u062E\u0644\u062A\u0634");
    if (it.qty === 0) return /*#__PURE__*/React.createElement(Badge, {
      tone: "danger"
    }, "\u062E\u0644\u0635");
    if (it.qty <= it.min) return /*#__PURE__*/React.createElement(Badge, {
      tone: "warn"
    }, "\u0642\u0631\u0628 \u064A\u062E\u0644\u0635");
    return /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "\u0645\u062A\u0648\u0641\u0631");
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Input, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "search",
      size: 20
    }),
    prominent: true,
    placeholder: "\u062F\u0648\u0651\u0631 \u0628\u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641\u2026",
    value: q,
    onChange: e => setQ(e.target.value),
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(Badge, {
    tone: lows ? "warn" : "success",
    style: {
      height: 34
    }
  }, lows ? `${lows} أصناف محتاجة طلب` : "مفيش نواقص"), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "plus",
      size: 20
    }),
    onClick: () => setAdding(true)
  }, "\u0635\u0646\u0641 \u062C\u062F\u064A\u062F")), /*#__PURE__*/React.createElement(Panel, {
    style: {
      flex: 1
    },
    bodyStyle: {
      padding: 0
    }
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "الصنف",
      width: "1.6fr"
    }, {
      label: "الكمية",
      width: "110px",
      align: "center"
    }, {
      label: "سعر الشراء",
      width: "130px",
      align: "center"
    }, {
      label: "سعر البيع",
      width: "130px",
      align: "center"
    }, {
      label: "حد الطلب",
      width: "110px",
      align: "center"
    }, {
      label: "الحالة",
      width: "240px"
    }],
    rows: visible.map(it => [/*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontWeight: 600,
        color: "var(--text-strong)"
      }
    }, it.model && /*#__PURE__*/React.createElement("button", {
      onClick: () => setOpenModel(v => !v),
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        border: "1px solid var(--indigo-200)",
        background: "var(--brand-wash)",
        color: "var(--brand)",
        borderRadius: "var(--radius-sm)",
        padding: "4px 10px",
        cursor: "pointer",
        fontFamily: "var(--font-ui)",
        fontSize: 13,
        fontWeight: 700
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: openModel ? "chevron-up" : "chevron-down",
      size: 14,
      color: "var(--brand)"
    }), "\u0645\u0648\u062F\u064A\u0644 \u0628\u062A\u0634\u0643\u064A\u0644\u0629"), it.name), /*#__PURE__*/React.createElement(Num, {
      color: it.qty < 0 ? "var(--warn)" : it.qty === 0 ? "var(--money-out)" : "var(--text-strong)"
    }, it.qty), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: it.buy,
      size: "sm",
      weight: 500,
      tone: "muted"
    }), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: it.sell,
      size: "sm",
      weight: 700
    }), /*#__PURE__*/React.createElement(Num, {
      color: "var(--text-subtle)",
      weight: 500
    }, it.min), stockBadge(it)])
  }), openModel && !q && /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "14px 4px 4px",
      padding: "16px 18px",
      background: "var(--surface-raised)",
      border: "1px dashed var(--border-default)",
      borderRadius: "var(--radius-md)",
      display: "flex",
      gap: 20,
      alignItems: "flex-start",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: 700,
      color: "var(--text-muted)",
      marginBottom: 10
    }
  }, "\u0639\u0628\u0627\u064A\u0629 \u0643\u0644\u0627\u0633\u064A\u0643 \u2014 \u0627\u0644\u062A\u0634\u0643\u064A\u0644\u0627\u062A (\u0645\u0642\u0627\u0633 \xD7 \u0644\u0648\u0646)"), /*#__PURE__*/React.createElement(VariantPicker, {
    sizes: ["52", "54", "56"],
    colors: [{
      name: "أسود",
      swatch: "#1f1f1f"
    }, {
      name: "كحلي",
      swatch: "#26324d"
    }, {
      name: "بني",
      swatch: "#5a3d28"
    }],
    stock: {
      "52|أسود": 6,
      "52|كحلي": 3,
      "52|بني": 4,
      "54|أسود": 0,
      "54|كحلي": 5,
      "54|بني": 2,
      "56|أسود": 8,
      "56|كحلي": 0,
      "56|بني": 1
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      paddingTop: 28
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "danger"
  }, "\u0645\u0642\u0627\u0633 54 \u0623\u0633\u0648\u062F \u062E\u0644\u0635"), /*#__PURE__*/React.createElement(Badge, {
    tone: "danger"
  }, "\u0645\u0642\u0627\u0633 56 \u0643\u062D\u0644\u064A \u062E\u0644\u0635"), /*#__PURE__*/React.createElement(Badge, {
    tone: "warn"
  }, "\u0645\u0642\u0627\u0633 56 \u0628\u0646\u064A \u2014 \u0622\u062E\u0631 \u0642\u0637\u0639\u0629"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)",
      maxWidth: 240
    }
  }, "\u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0639\u0644\u0649 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u0648\u0644\u064A\u0641\u0629 \u2014 \u0645\u0634 \xAB\u0627\u0644\u0639\u0628\u0627\u064A\u0629 \u062E\u0644\u0635\u062A\xBB.")))), /*#__PURE__*/React.createElement(NewItemModal, {
    open: adding,
    onClose: () => setAdding(false),
    onSave: it => {
      setItems(prev => [it, ...prev]);
      setAdding(false);
      setToast(it);
      clearTimeout(InventoryScreen._t);
      InventoryScreen._t = setTimeout(() => setToast(null), 3000);
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "success",
    title: "\u0627\u062A\u0633\u062C\u0644 \u0627\u0644\u0635\u0646\u0641",
    message: `«${toast.name}» بقى جاهز للبيع والبحث.`,
    onClose: () => setToast(null)
  })));
}

/* صنف جديد — الاسم وسعر البيع بس الإجباريين؛ الباقي بعدين.
   لو سعر البيع أقل من الشراء — تنبيه كهرماني من غير منع. */
function NewItemModal({
  open,
  onClose,
  onSave
}) {
  const {
    Input,
    Button
  } = window.YomeyaDesignSystem_0000dd;
  const [name, setName] = React.useState("");
  const [barcode, setBarcode] = React.useState("");
  const [buy, setBuy] = React.useState("");
  const [sell, setSell] = React.useState("");
  const [qty, setQty] = React.useState("");
  const [min, setMin] = React.useState("");
  const n = v => parseFloat(String(v).replace(/,/g, "")) || 0;
  const belowCost = n(sell) > 0 && n(buy) > 0 && n(sell) < n(buy);
  const valid = name.trim() && n(sell) > 0;
  const save = () => {
    if (!valid) return;
    onSave({
      name: name.trim(),
      buy: n(buy),
      sell: n(sell),
      qty: n(qty),
      min: n(min) || 5
    });
    setName("");
    setBarcode("");
    setBuy("");
    setSell("");
    setQty("");
    setMin("");
  };
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: "\u0635\u0646\u0641 \u062C\u062F\u064A\u062F",
    icon: "package-plus",
    width: 560,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: onClose,
      style: {
        flex: 1
      }
    }, "\u0625\u0644\u063A\u0627\u0621"), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      disabled: !valid,
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "check",
        size: 20
      }),
      onClick: save,
      style: {
        flex: 2
      }
    }, "\u0633\u062C\u0651\u0644 \u0627\u0644\u0635\u0646\u0641"))
  }, /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement(FormGrid, null, /*#__PURE__*/React.createElement(FieldFull, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641",
    placeholder: "\u0634\u0627\u064A \u0627\u0644\u0639\u0631\u0648\u0633\u0629 250\u062C\u0645",
    value: name,
    onChange: e => setName(e.target.value),
    autoFocus: true
  })), /*#__PURE__*/React.createElement(Input, {
    label: "\u0633\u0639\u0631 \u0627\u0644\u0634\u0631\u0627\u0621",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: buy,
    onChange: e => setBuy(e.target.value)
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0633\u0639\u0631 \u0627\u0644\u0628\u064A\u0639",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: sell,
    onChange: e => setSell(e.target.value)
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629",
    numeric: true,
    placeholder: "0",
    value: qty,
    onChange: e => setQty(e.target.value)
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u062D\u062F \u0627\u0644\u0637\u0644\u0628",
    numeric: true,
    placeholder: "5",
    value: min,
    onChange: e => setMin(e.target.value)
  }), /*#__PURE__*/React.createElement(FieldFull, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F",
    numeric: true,
    placeholder: "\u0627\u0645\u0633\u062D\u0647 \u0628\u0627\u0644\u0645\u0627\u0633\u062D \u0623\u0648 \u0627\u0643\u062A\u0628\u0647",
    value: barcode,
    onChange: e => setBarcode(e.target.value)
  }))), belowCost && /*#__PURE__*/React.createElement(Callout, {
    tone: "warn",
    icon: "triangle-alert"
  }, "\u0628\u062A\u0628\u064A\u0639 \u0628\u0623\u0642\u0644 \u0645\u0646 \u062A\u0645\u0646\u0647\u0627 \u2014 \u062A\u0645\u0627\u0645 \u0644\u0648 \u062F\u0647 \u0642\u0635\u062F\u0643\u060C \u0645\u0634 \u0647\u0646\u0648\u0642\u0641\u0643."), /*#__PURE__*/React.createElement(ModalNote, null, "\u0627\u0644\u0627\u0633\u0645 \u0648\u0633\u0639\u0631 \u0627\u0644\u0628\u064A\u0639 \u0628\u0633 \u0627\u0644\u0644\u064A \u0644\u0627\u0632\u0645\u064A\u0646 \u2014 \u0623\u064A \u062D\u0627\u062C\u0629 \u062A\u0627\u0646\u064A\u0629 \u062A\u062A\u0638\u0628\u0637 \u0648\u0627\u0646\u062A \u0634\u063A\u0627\u0644.")));
}
Object.assign(window, {
  InventoryScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/InventoryScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/LockScreen.jsx
try { (() => {
/* شاشة القفل — رقم سري 4 أرقام على خلفية الحبر.
   البيع مفتوح دايمًا؛ القفل بيحمي الدفاتر والتقارير والإعدادات بس.
   (بروتوتايب: أي 4 أرقام بتفتح.) */
function LockScreen({
  onUnlock,
  onSell
}) {
  const [pin, setPin] = React.useState("");
  const press = d => {
    setPin(p => {
      if (p.length >= 4) return p;
      const next = p + d;
      if (next.length === 4) setTimeout(() => onUnlock && onUnlock(), 240);
      return next;
    });
  };
  React.useEffect(() => {
    const k = e => {
      if (/^[0-9]$/.test(e.key)) press(e.key);else if (e.key === "Backspace") setPin(p => p.slice(0, -1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const keyStyle = {
    width: 76,
    height: 64,
    border: "none",
    borderRadius: "var(--radius-md)",
    background: "rgba(255,255,255,0.08)",
    color: "#fff",
    cursor: "pointer",
    fontFamily: "var(--font-number)",
    fontSize: 26,
    fontWeight: 700,
    transition: "background var(--duration-fast)"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 80,
      background: "var(--surface-brand)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 22
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 46,
      height: 46,
      display: "inline-flex",
      color: "#fff"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 48 48",
    fill: "none"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M11 5.5h17.5L37 14v25.5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3Z",
    fill: "currentColor"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M28.5 5.5 37 14h-6.5a2 2 0 0 1-2-2V5.5Z",
    fill: "#2C376B",
    fillOpacity: "0.5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "19",
    width: "18",
    height: "2.4",
    rx: "1.2",
    fill: "#2C376B",
    fillOpacity: "0.55"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "25",
    width: "14",
    height: "2.4",
    rx: "1.2",
    fill: "#2C376B",
    fillOpacity: "0.55"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "32",
    width: "18",
    height: "3.4",
    rx: "1.7",
    fill: "#2C376B"
  }))), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 900,
      fontSize: 40,
      color: "#fff",
      lineHeight: 1
    }
  }, "\u064A\u0648\u0645\u064A\u0629")), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      color: "var(--indigo-200)"
    }
  }, "\u0627\u062F\u062E\u0644 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0633\u0631\u064A"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 14,
      direction: "ltr"
    }
  }, [0, 1, 2, 3].map(i => /*#__PURE__*/React.createElement("span", {
    key: i,
    style: {
      width: 16,
      height: 16,
      borderRadius: "50%",
      background: i < pin.length ? "#fff" : "rgba(255,255,255,0.18)",
      border: "1px solid rgba(255,255,255,0.4)",
      transition: "background var(--duration-fast)"
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(3, 76px)",
      gap: 10,
      direction: "ltr"
    }
  }, ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(d => /*#__PURE__*/React.createElement("button", {
    key: d,
    style: keyStyle,
    onClick: () => press(d),
    onMouseEnter: e => e.currentTarget.style.background = "rgba(255,255,255,0.16)",
    onMouseLeave: e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"
  }, d)), /*#__PURE__*/React.createElement("button", {
    style: {
      ...keyStyle,
      fontFamily: "var(--font-ui)",
      fontSize: 17,
      fontWeight: 700
    },
    onClick: () => setPin(""),
    onMouseEnter: e => e.currentTarget.style.background = "rgba(255,255,255,0.16)",
    onMouseLeave: e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"
  }, "\u0645\u0633\u062D"), /*#__PURE__*/React.createElement("button", {
    style: keyStyle,
    onClick: () => press("0"),
    onMouseEnter: e => e.currentTarget.style.background = "rgba(255,255,255,0.16)",
    onMouseLeave: e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"
  }, "0"), /*#__PURE__*/React.createElement("span", null)), onSell && /*#__PURE__*/React.createElement("button", {
    onClick: onSell,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      height: 48,
      padding: "0 24px",
      borderRadius: "var(--radius-md)",
      border: "1px solid rgba(255,255,255,0.35)",
      background: "transparent",
      color: "#fff",
      cursor: "pointer",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      transition: "background var(--duration-fast)"
    },
    onMouseEnter: e => e.currentTarget.style.background = "rgba(255,255,255,0.1)",
    onMouseLeave: e => e.currentTarget.style.background = "transparent"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "shopping-cart",
    size: 19
  }), "\u0643\u0645\u0651\u0644 \u0628\u064A\u0639 \u2014 \u0645\u0646 \u063A\u064A\u0631 \u0627\u0644\u0631\u0642\u0645"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--indigo-200)",
      maxWidth: 360,
      textAlign: "center",
      lineHeight: 1.7
    }
  }, "\u0627\u0644\u0642\u0641\u0644 \u0628\u064A\u062D\u0645\u064A \u0627\u0644\u062F\u0641\u0627\u062A\u0631 \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2014 \u0648\u0627\u0644\u0628\u064A\u0639 \u0634\u063A\u0627\u0644 \u0639\u0627\u062F\u064A \u0645\u0646 \u063A\u064A\u0631 \u0627\u0644\u0631\u0642\u0645."));
}
Object.assign(window, {
  LockScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/LockScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/ReportsScreen.jsx
try { (() => {
/* التقارير — "المحل كسبان ولا خسران؟"
   Six ready-made reports, no report builder. Each answers one question. */
function ReportsScreen() {
  const {
    StatCard,
    MoneyAmount,
    Badge,
    DebtAgeBadge,
    Button,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [rep, setRep] = React.useState("pnl");
  const [toast, setToast] = React.useState(null);
  const flash = t => {
    setToast(t);
    clearTimeout(ReportsScreen._t);
    ReportsScreen._t = setTimeout(() => setToast(null), 2800);
  };
  const REPORTS = [{
    key: "day",
    label: "ملخص اليوم",
    icon: "sun",
    q: "النهارده طلع إيه؟"
  }, {
    key: "pnl",
    label: "الأرباح والخسائر",
    icon: "scale",
    q: "كسبان ولا خسران؟"
  }, {
    key: "top",
    label: "الأكثر مبيعًا والأكثر ربحًا",
    icon: "trophy",
    q: "أركّز على إيه؟"
  }, {
    key: "low",
    label: "النواقص",
    icon: "package-x",
    q: "أطلب إيه من المورد؟"
  }, {
    key: "debt",
    label: "الديون وأعمارها",
    icon: "notebook-tabs",
    q: "أحصّل من مين؟"
  }, {
    key: "cash",
    label: "كشف الخزنة",
    icon: "wallet",
    q: "الفلوس راحت فين؟"
  }];
  const pnlRow = (label, v, tone, opts = {}) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "13px 4px",
      borderBottom: opts.last ? "none" : "1px solid var(--border-subtle)",
      background: opts.hero ? "var(--money-in-wash)" : "transparent",
      borderRadius: opts.hero ? "var(--radius-md)" : 0,
      paddingInline: opts.hero ? 14 : 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: opts.hero ? "var(--text-lg)" : "var(--text-md)",
      fontWeight: opts.hero ? 800 : 500,
      color: "var(--text-strong)"
    }
  }, label), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: v,
    size: opts.hero ? "lg" : "md",
    tone: tone,
    weight: opts.hero ? 800 : 700
  }));
  const topSell = [["شاي العروسة 250جم", "214 قطعة"], ["مياه حياة 1.5ل", "180 قطعة"], ["شيبسي كبير", "166 قطعة"], ["لبن جهينة 1ل", "97 قطعة"]];
  const topProfit = [["عباية كلاسيك", 4200], ["جبنة بيضا 1ك", 1130], ["رز الضحى 1ك", 940], ["زيت عافية 1ل", 610]];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "300px 1fr",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    title: "6 \u062A\u0642\u0627\u0631\u064A\u0631 \u062C\u0627\u0647\u0632\u0629",
    icon: "chart-no-axes-column",
    bodyStyle: {
      padding: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, REPORTS.map(r => {
    const on = r.key === rep;
    return /*#__PURE__*/React.createElement("button", {
      key: r.key,
      onClick: () => setRep(r.key),
      style: {
        display: "flex",
        alignItems: "flex-start",
        gap: 11,
        padding: "11px 13px",
        borderRadius: "var(--radius-md)",
        border: "none",
        cursor: "pointer",
        textAlign: "start",
        background: on ? "var(--brand-tint)" : "transparent"
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: r.icon,
      size: 20,
      color: on ? "var(--brand)" : "var(--text-subtle)",
      style: {
        flex: "none",
        marginTop: 2
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 2,
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-md)",
        fontWeight: on ? 800 : 600,
        color: on ? "var(--brand)" : "var(--text-strong)",
        lineHeight: 1.35
      }
    }, r.label), /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: "var(--font-ui)",
        fontSize: 13,
        color: "var(--text-subtle)",
        lineHeight: 1.4
      }
    }, r.q)));
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: 0,
      overflowY: "auto",
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, rep === "pnl" && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0623\u0631\u0628\u0627\u062D \u0648\u0627\u0644\u062E\u0633\u0627\u0626\u0631 \u2014 \u0634\u0647\u0631 \u0645\u0627\u064A\u0648",
    icon: "scale"
  }, pnlRow("بعت بكام؟", 96400, "in"), pnlRow("− تمن البضاعة اللي اتباعت", -71900, "out"), pnlRow("= ربح البضاعة", 24500, "neutral"), pnlRow("− مصروفات المحل", -9300, "out"), pnlRow("= الصافي — انت كسبان", 15200, "in", {
    hero: true
  }), pnlRow("سحب شخصي (سطر لوحده، مش مصروف)", -6500, "out", {
    last: true
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 12,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0627\u0644\u0645\u0639\u0627\u062F\u0644\u0629 \u0627\u0644\u0628\u0633\u064A\u0637\u0629 \u0646\u0641\u0633\u0647\u0627 \u0627\u0644\u0644\u064A \u0641\u064A \u062F\u0645\u0627\u063A\u0643 \u2014 \u0645\u0646 \u063A\u064A\u0631 \u0648\u0644\u0627 \u0645\u0635\u0637\u0644\u062D \u0645\u062D\u0627\u0633\u0628\u064A.")), rep === "top" && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0645\u0628\u064A\u0639\u064B\u0627",
    icon: "trophy"
  }, topSell.map(([n, c], i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      justifyContent: "space-between",
      padding: "12px 4px",
      borderBottom: i < 3 ? "1px solid var(--border-subtle)" : "none"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: "var(--text-strong)",
      fontFamily: "var(--font-ui)"
    }
  }, n), /*#__PURE__*/React.createElement(Num, {
    color: "var(--text-muted)",
    weight: 600
  }, c)))), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0631\u0628\u062D\u064B\u0627",
    icon: "gem",
    action: /*#__PURE__*/React.createElement(Badge, {
      tone: "brand"
    }, "\u0645\u0634 \u0646\u0641\u0633 \u0627\u0644\u0642\u0627\u0626\u0645\u0629!")
  }, topProfit.map(([n, v], i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      justifyContent: "space-between",
      padding: "12px 4px",
      borderBottom: i < 3 ? "1px solid var(--border-subtle)" : "none"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: "var(--text-strong)",
      fontFamily: "var(--font-ui)"
    }
  }, n), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: v,
    tone: "in",
    size: "sm"
  }))))), rep === "low" && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0646\u0648\u0627\u0642\u0635 \u2014 \u0642\u0627\u064A\u0645\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A",
    icon: "package-x",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "printer",
        size: 17
      }),
      onClick: () => flash({
        title: "اتبعتت للطابعة",
        message: "ورقة نواقص جاهزة — خدها للمورد."
      })
    }, "\u0627\u0637\u0628\u0639\u0647\u0627 \u0648\u062E\u062F\u0647\u0627 \u0644\u0644\u0645\u0648\u0631\u062F")
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "الصنف",
      width: "1fr"
    }, {
      label: "فاضل",
      width: "110px",
      align: "center"
    }, {
      label: "حد الطلب",
      width: "110px",
      align: "center"
    }, {
      label: "الحالة",
      width: "190px"
    }],
    rows: [["سكر أبيض 1ك", /*#__PURE__*/React.createElement(Num, {
      color: "var(--warn)"
    }, "-2"), /*#__PURE__*/React.createElement(Num, {
      weight: 500,
      color: "var(--text-subtle)"
    }, "15"), /*#__PURE__*/React.createElement(Badge, {
      tone: "warn"
    }, "\u0633\u0627\u0644\u0628 \u2014 \u0633\u062C\u0651\u0644 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629")], ["زيت عافية 1ل", /*#__PURE__*/React.createElement(Num, {
      color: "var(--money-out)"
    }, "0"), /*#__PURE__*/React.createElement(Num, {
      weight: 500,
      color: "var(--text-subtle)"
    }, "8"), /*#__PURE__*/React.createElement(Badge, {
      tone: "danger"
    }, "\u062E\u0644\u0635")], ["عباية كلاسيك — 54 أسود", /*#__PURE__*/React.createElement(Num, {
      color: "var(--money-out)"
    }, "0"), /*#__PURE__*/React.createElement(Num, {
      weight: 500,
      color: "var(--text-subtle)"
    }, "2"), /*#__PURE__*/React.createElement(Badge, {
      tone: "danger"
    }, "\u062E\u0644\u0635")], ["رز الضحى 1ك", /*#__PURE__*/React.createElement(Num, {
      color: "var(--warn)"
    }, "9"), /*#__PURE__*/React.createElement(Num, {
      weight: 500,
      color: "var(--text-subtle)"
    }, "10"), /*#__PURE__*/React.createElement(Badge, {
      tone: "warn"
    }, "\u0642\u0631\u0628 \u064A\u062E\u0644\u0635")]]
  })), rep === "debt" && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u062F\u064A\u0648\u0646 \u0648\u0623\u0639\u0645\u0627\u0631\u0647\u0627 \u2014 \u0628\u0627\u0644\u0623\u0642\u062F\u0645",
    icon: "notebook-tabs"
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "العميل",
      width: "1fr"
    }, {
      label: "ليك عنده",
      width: "150px",
      align: "center"
    }, {
      label: "من امتى",
      width: "170px"
    }],
    rows: [["الحاج سامي", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: 450,
      tone: "out",
      size: "sm"
    }), /*#__PURE__*/React.createElement(DebtAgeBadge, {
      days: 34
    })], ["أم محمد", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: 275,
      tone: "out",
      size: "sm"
    }), /*#__PURE__*/React.createElement(DebtAgeBadge, {
      days: 12
    })], ["أسطى رمضان", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: 90,
      tone: "out",
      size: "sm"
    }), /*#__PURE__*/React.createElement(DebtAgeBadge, {
      days: 4
    })]]
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 12,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0623\u064A \u062F\u064A\u0646 \u0639\u062F\u0651\u0649 30 \u064A\u0648\u0645 \u0628\u064A\u062A\u0638\u0644\u0644 \u0623\u062D\u0645\u0631 \u2014 \u062D\u0635\u0651\u0644\u0647 \u0627\u0644\u0623\u0648\u0644.")), rep === "day" && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0628\u0639\u062A \u0628\u0643\u0627\u0645 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647\u061F",
    value: 4830,
    money: true,
    tone: "in",
    sub: "38 \u0641\u0627\u062A\u0648\u0631\u0629"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0631\u0628\u062D \u0627\u0644\u0628\u0636\u0627\u0639\u0629",
    value: 1140,
    money: true,
    tone: "in"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0645\u0635\u0631\u0648\u0641\u0627\u062A \u0627\u0644\u064A\u0648\u0645",
    value: 530,
    money: true,
    tone: "neutral"
  }), /*#__PURE__*/React.createElement(StatCard, {
    label: "\u062F\u064A\u0648\u0646 \u062C\u062F\u064A\u062F\u0629 (\u0622\u062C\u0644)",
    value: 365,
    money: true,
    tone: "neutral"
  })), rep === "cash" && /*#__PURE__*/React.createElement(Panel, {
    title: "\u0643\u0634\u0641 \u0627\u0644\u062E\u0632\u0646\u0629 \u2014 \u0645\u062E\u062A\u0635\u0631 \u0627\u0644\u064A\u0648\u0645",
    icon: "wallet"
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "الحركة",
      width: "1fr"
    }, {
      label: "المبلغ",
      width: "170px",
      align: "center"
    }],
    rows: [["بيع كاش (31 فاتورة)", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: 4465,
      tone: "in",
      size: "sm",
      showSign: true
    })], ["تحصيل ديون", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: 100,
      tone: "in",
      size: "sm",
      showSign: true
    })], ["شراء بضاعة + دفعات موردين", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: -4000,
      tone: "out",
      size: "sm",
      showSign: true
    })], ["مصروفات", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: -530,
      tone: "out",
      size: "sm",
      showSign: true
    })], ["سحب شخصي", /*#__PURE__*/React.createElement(MoneyAmount, {
      value: -300,
      tone: "out",
      size: "sm",
      showSign: true
    })]]
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 12,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0627\u0644\u0643\u0634\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u0628\u0633\u0637\u0631 \u0644\u0643\u0644 \u062D\u0631\u0643\u0629 \u0641\u064A \u0634\u0627\u0634\u0629 \xAB\u0627\u0644\u062E\u0632\u0646\u0629\xBB."))), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "info",
    title: toast.title,
    message: toast.message,
    onClose: () => setToast(null)
  })));
}
Object.assign(window, {
  ReportsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/ReportsScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/SaleScreen.jsx
try { (() => {
/* The Sale screen — heart of Yomeya. Interactive: add items from the
   quick grid or the search/barcode field, adjust the current row with
   +/-, take cash (F2) through the payment modal, or sell on credit (F3).
   Keyboard-first, exactly as the product plan describes. */
function SaleScreen() {
  const {
    SearchBarcodeInput,
    QuickGrid,
    InvoiceTable,
    TotalPanel,
    Button,
    PaymentModal,
    Toast,
    EmptyState
  } = window.YomeyaDesignSystem_0000dd;
  const [rows, setRows] = React.useState([{
    name: "شاي العروسة 250جم",
    qty: 2,
    price: 40
  }, {
    name: "رز الضحى 1ك",
    qty: 1,
    price: 135
  }]);
  const [active, setActive] = React.useState(0);
  const [query, setQuery] = React.useState("");
  const [discount, setDiscount] = React.useState(0);
  const [paying, setPaying] = React.useState(false);
  const [returning, setReturning] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const subtotal = rows.reduce((s, r) => s + r.qty * r.price, 0);
  const total = Math.max(0, subtotal - discount);
  const flash = t => {
    setToast(t);
    clearTimeout(flash._t);
    flash._t = setTimeout(() => setToast(null), 3200);
  };
  const addItem = item => {
    setRows(prev => {
      const i = prev.findIndex(r => r.name === item.name);
      if (i >= 0) {
        const next = [...prev];
        next[i] = {
          ...next[i],
          qty: next[i].qty + 1
        };
        setActive(i);
        return next;
      }
      setActive(prev.length);
      return [...prev, {
        name: item.name,
        qty: 1,
        price: item.price
      }];
    });
  };
  const quickSale = () => {
    addItem({
      name: "بيع متنوع",
      price: 25,
      note: "بيع سريع"
    });
    flash({
      tone: "info",
      title: "بيع سريع",
      message: "سطر بسعر يدوي — عدّل السعر من السطر."
    });
  };
  const onSearch = val => {
    const found = YOMEYA_CATALOG.find(c => c.name.includes(val.trim()));
    if (found) {
      addItem(found);
      setQuery("");
    } else if (val.trim()) quickSale();
  };
  const bump = delta => setRows(prev => {
    if (!prev[active]) return prev;
    const next = [...prev];
    const q = next[active].qty + delta;
    if (q <= 0) {
      next.splice(active, 1);
      setActive(Math.max(0, active - 1));
      return next;
    }
    next[active] = {
      ...next[active],
      qty: q
    };
    return next;
  });
  const confirmCash = ({
    change
  }) => {
    setPaying(false);
    flash({
      tone: "success",
      title: "اتسجلت الفاتورة",
      message: `كاش — الباقي ${change.toLocaleString("en-US", {
        minimumFractionDigits: 2
      })} ج.م. اتحفظت ونزلت من المخزون.`
    });
    setRows([]);
    setActive(0);
    setDiscount(0);
    setQuery("");
  };
  const sellCredit = () => {
    if (!rows.length) return;
    flash({
      tone: "info",
      title: "بيع آجل",
      message: "اختار العميل وهيتسجل على دفتره — «ليك عنده»."
    });
    setRows([]);
    setActive(0);
    setDiscount(0);
  };
  React.useEffect(() => {
    const onKey = e => {
      if (paying || returning) return; // modal owns the keyboard
      if (e.key === "F2") {
        e.preventDefault();
        if (rows.length) setPaying(true);
      } else if (e.key === "F3") {
        e.preventDefault();
        sellCredit();
      } else if (e.key === "F4") {
        e.preventDefault();
        setDiscount(d => d ? 0 : 5);
      } else if (e.key === "F5") {
        e.preventDefault();
        quickSale();
      } else if (e.key === "F8") {
        e.preventDefault();
        setReturning(true);
      } else if (e.key === "Escape") {
        setRows([]);
        setActive(0);
        setDiscount(0);
      } else if (e.key === "+") bump(1);else if (e.key === "-") bump(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      height: "100%",
      padding: 24,
      gap: 16,
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(SearchBarcodeInput, {
    value: query,
    onChange: e => setQuery(e.target.value),
    onSubmit: onSearch,
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "md",
    fKey: "F5",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "zap",
      size: 20
    }),
    onClick: quickSale
  }, "\u0628\u064A\u0639 \u0633\u0631\u064A\u0639")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "300px 1fr",
      gap: 16,
      flex: 1,
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: 700,
      color: "var(--text-muted)",
      marginBottom: 8
    }
  }, "\u0623\u0643\u062A\u0631 12 \u0635\u0646\u0641"), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowY: "auto",
      paddingInlineEnd: 4
    }
  }, /*#__PURE__*/React.createElement(QuickGrid, {
    items: YOMEYA_CATALOG,
    columns: 2,
    onPick: addItem
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minHeight: 0,
      overflowY: "auto"
    }
  }, rows.length ? /*#__PURE__*/React.createElement(InvoiceTable, {
    rows: rows,
    activeIndex: active,
    onRowClick: setActive
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--surface-card)",
      border: "1px dashed var(--border-default)",
      borderRadius: "var(--radius-md)"
    }
  }, /*#__PURE__*/React.createElement(EmptyState, {
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "shopping-cart",
      size: 34,
      color: "var(--brand)"
    }),
    title: "\u0627\u0628\u062F\u0623 \u0628\u064A\u0639\u0629 \u062C\u062F\u064A\u062F\u0629",
    message: "\u062F\u0648\u0633 \u0639\u0644\u0649 \u0635\u0646\u0641 \u0645\u0646 \u0627\u0644\u0634\u0628\u0643\u0629\u060C \u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0647 \u0623\u0648 \u0627\u0645\u0633\u062D \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0641\u0648\u0642."
  }))), /*#__PURE__*/React.createElement(TotalPanel, {
    total: total,
    itemCount: rows.reduce((s, r) => s + r.qty, 0),
    discount: discount
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "success",
    size: "lg",
    fKey: "F2",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "banknote",
      size: 22
    }),
    onClick: () => rows.length && setPaying(true),
    style: {
      flex: 2
    }
  }, "\u0643\u0627\u0634"), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    size: "lg",
    fKey: "F3",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "notebook-pen",
      size: 22
    }),
    onClick: sellCredit,
    style: {
      flex: 2
    }
  }, "\u0622\u062C\u0644"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "lg",
    fKey: "F4",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "percent",
      size: 20
    }),
    onClick: () => setDiscount(d => d ? 0 : 5),
    style: {
      flex: 1
    }
  }, "\u062E\u0635\u0645"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "lg",
    fKey: "F8",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "undo-2",
      size: 20
    }),
    onClick: () => setReturning(true),
    style: {
      flex: 1
    }
  }, "\u0645\u0631\u062A\u062C\u0639"), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost",
    size: "lg",
    onClick: () => {
      setRows([]);
      setActive(0);
      setDiscount(0);
    }
  }, "\u0625\u0644\u063A\u0627\u0621 (Esc)")), /*#__PURE__*/React.createElement(PaymentModal, {
    total: total,
    open: paying,
    onConfirm: confirmCash,
    onClose: () => setPaying(false)
  }), /*#__PURE__*/React.createElement(ReturnModal, {
    open: returning,
    onClose: () => setReturning(false),
    onDone: (it, qty, refund) => {
      setReturning(false);
      flash({
        tone: "info",
        title: "اتسجل المرتجع",
        message: `رجّعنا ${refund.toLocaleString("en-US", {
          minimumFractionDigits: 2
        })} ج.م من الدرج — والبضاعة رجعت المخزون.`
      });
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: toast.tone,
    title: toast.title,
    message: toast.message,
    onClose: () => setToast(null)
  })));
}

/* مرتجع — اختار الصنف من آخر الفواتير، حدد الكمية، والفلوس ترجع من الدرج. */
function ReturnModal({
  open,
  onClose,
  onDone
}) {
  const {
    Button,
    MoneyAmount
  } = window.YomeyaDesignSystem_0000dd;
  const recent = [{
    inv: 311,
    name: "شاي العروسة 250جم",
    price: 40
  }, {
    inv: 311,
    name: "رز الضحى 1ك",
    price: 135
  }, {
    inv: 310,
    name: "زيت عافية 1ل",
    price: 72
  }, {
    inv: 309,
    name: "صابون رابسو",
    price: 26
  }];
  const [sel, setSel] = React.useState(0);
  const [qty, setQty] = React.useState(1);
  const it = recent[sel];
  const refund = qty * it.price;
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: "\u0645\u0631\u062A\u062C\u0639 \u2014 \u0631\u062C\u0651\u0639 \u0635\u0646\u0641",
    icon: "undo-2",
    width: 520,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: onClose,
      style: {
        flex: 1
      }
    }, "\u0631\u062C\u0648\u0639"), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "undo-2",
        size: 20
      }),
      onClick: () => onDone(it, qty, refund),
      style: {
        flex: 2
      }
    }, "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u0631\u062A\u062C\u0639"))
  }, /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FieldLabel, null, "\u0645\u0646 \u0622\u062E\u0631 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, recent.map((r, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    onClick: () => setSel(i),
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: "12px 14px",
      borderRadius: "var(--radius-md)",
      cursor: "pointer",
      textAlign: "start",
      border: `1.5px solid ${i === sel ? "var(--brand)" : "var(--border-default)"}`,
      background: i === sel ? "var(--brand-tint)" : "var(--surface-card)",
      transition: "background var(--duration-fast), border-color var(--duration-fast)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: i === sel ? 700 : 500,
      color: i === sel ? "var(--brand)" : "var(--text-strong)"
    }
  }, r.name), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 13,
      color: "var(--text-subtle)"
    }
  }, "\u0641\u0627\u062A\u0648\u0631\u0629 #", r.inv), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: r.price,
    size: "sm",
    weight: 600
  })))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FieldLabel, null, "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0631\u062A\u062C\u0639\u0629"), /*#__PURE__*/React.createElement(ChipGroup, {
    options: [1, 2, 3, 4],
    value: qty,
    onChange: setQty
  })), /*#__PURE__*/React.createElement(Callout, {
    tone: "out",
    right: /*#__PURE__*/React.createElement(MoneyAmount, {
      value: refund,
      tone: "out",
      size: "md"
    })
  }, "\u064A\u0631\u062C\u0639 \u0644\u0644\u0632\u0628\u0648\u0646 \u0645\u0646 \u0627\u0644\u062F\u0631\u062C"), /*#__PURE__*/React.createElement(ModalNote, null, "\u0627\u0644\u0628\u0636\u0627\u0639\u0629 \u0628\u062A\u0631\u062C\u0639 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0644\u0648\u062D\u062F\u0647\u0627 \u2014 \u0648\u0627\u0644\u0645\u0631\u062A\u062C\u0639 \u0628\u064A\u0628\u0627\u0646 \u0641\u064A \u0643\u0634\u0641 \u0627\u0644\u062E\u0632\u0646\u0629 \u0648\u062A\u0642\u0641\u064A\u0644\u0629 \u0627\u0644\u064A\u0648\u0645.")));
}
Object.assign(window, {
  SaleScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/SaleScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/SettingsScreen.jsx
try { (() => {
/* الإعدادات — "بياناتي في أمان؟ وأظبط إيه؟"
   Backup first (the most important feature in the product), then shop
   data, printer, and the optional PIN lock. */
function SettingsScreen() {
  const {
    Input,
    Button,
    Badge,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [pin, setPin] = React.useState(true);
  const [wizard, setWizard] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const act = (t, m, tone = "success") => {
    setToast({
      t,
      m,
      tone
    });
    clearTimeout(act._t);
    act._t = setTimeout(() => setToast(null), 3000);
  };
  const backups = [{
    where: "على نفس الجهاز",
    detail: "مع كل تقفيلة + كل ساعة",
    icon: "hard-drive",
    last: "النهارده 10:42م",
    ok: true
  }, {
    where: "فلاشة USB",
    detail: "سيب فلاشة مخصوصة في الجهاز",
    icon: "usb",
    last: "النهارده 10:42م",
    ok: true
  }, {
    where: "Google Drive",
    detail: "أول ما النت يرجع بيلحق لوحده",
    icon: "cloud",
    last: "النهارده 9:00م",
    ok: true
  }];
  const row = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "13px 4px",
    borderBottom: "1px solid var(--border-subtle)"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1.2fr 1fr",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box",
      alignContent: "start",
      overflowY: "auto"
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u2014 3 \u0646\u0633\u062E\u060C \u0627\u062A\u0646\u064A\u0646 \u0628\u0631\u0647 \u0627\u0644\u062C\u0647\u0627\u0632",
    icon: "shield-check",
    action: /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "\u0643\u0644\u0647 \u062A\u0645\u0627\u0645")
  }, backups.map((b, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      ...row,
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: b.icon,
    size: 20,
    color: "var(--text-muted)"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 700,
      color: "var(--text-strong)"
    }
  }, b.where), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 13,
      color: "var(--text-subtle)"
    }
  }, b.detail))), /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "\u2705 ", b.last))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "archive-restore",
      size: 19
    }),
    onClick: () => act("معاينة قبل الاسترجاع", "«النسخة دي آخرها النهارده 10:42م وفيها 311 فاتورة» — تنفّذ؟", "info"),
    style: {
      flex: 1
    }
  }, "\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0628\u0636\u063A\u0637\u0629 \u0648\u0627\u062D\u062F\u0629"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "flask-conical",
      size: 19
    }),
    onClick: () => act("بروفة الاسترجاع", "آخر نسخة اتفتحت وسليمة — الباك أب اللي ما اتجربش مش باك أب."),
    style: {
      flex: 1
    }
  }, "\u0628\u0631\u0648\u0641\u0629 \u0627\u0633\u062A\u0631\u062C\u0627\u0639"))), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644",
    icon: "store",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "sm",
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "wand-sparkles",
        size: 17
      }),
      onClick: () => setWizard(true)
    }, "\u0645\u0639\u0627\u0644\u062C \u0623\u0648\u0644 \u0645\u0631\u0629")
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 13
    }
  }, /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062D\u0644 (\u0628\u064A\u062A\u0637\u0628\u0639 \u0639\u0644\u0649 \u0627\u0644\u0625\u064A\u0635\u0627\u0644)",
    defaultValue: "\u0645\u062D\u0644 \u0627\u0644\u062D\u0627\u062C \u0633\u0627\u0645\u064A \u0644\u0644\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0645\u0646\u0632\u0644\u064A\u0629"
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    defaultValue: "\u0634\u0627\u0631\u0639 \u0627\u0644\u0645\u0644\u0643 \u0641\u064A\u0635\u0644 \u2014 \u0627\u0644\u062C\u064A\u0632\u0629"
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    numeric: true,
    defaultValue: "0100 123 4567"
  }))), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0637\u0627\u0628\u0639\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644\u0627\u062A",
    icon: "printer"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...row
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "printer-check",
    size: 20,
    color: "var(--money-in)"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, "XPrinter XP-58 \u2014 \u0645\u062A\u0648\u0635\u0644\u0629")), /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "\u0634\u063A\u0627\u0644\u0629")), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 12,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0627\u0644\u0637\u0627\u0628\u0639\u0629 \u0648\u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0627\u0646 \u2014 \u0627\u0644\u0646\u0638\u0627\u0645 \u0643\u0627\u0645\u0644 \u0645\u0646 \u063A\u064A\u0631\u0647\u0645."), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "sm",
    style: {
      marginTop: 8
    },
    onClick: () => act("طباعة تجريبية", "اتبعت إيصال تجريبي للطابعة.")
  }, "\u0627\u0637\u0628\u0639 \u0625\u064A\u0635\u0627\u0644 \u062A\u062C\u0631\u0628\u0629")), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0633\u0631\u064A",
    icon: "lock"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...row,
      borderBottom: "none"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 700,
      color: "var(--text-strong)"
    }
  }, "\u0642\u0641\u0644 \u0627\u0644\u062F\u0641\u0627\u062A\u0631 \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 13,
      color: "var(--text-subtle)"
    }
  }, "\u0627\u0644\u0628\u064A\u0639 \u0645\u0641\u062A\u0648\u062D \u062F\u0627\u064A\u0645\u064B\u0627 \u2014 \u0627\u0644\u0642\u0641\u0644 \u0639\u0644\u0649 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0628\u0633")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setPin(!pin);
      act(pin ? "اتفتح القفل" : "اتقفل", pin ? "الدفاتر مفتوحة من غير رقم سري." : "محدش هيشوف حساباتك من غير الرقم.");
    },
    "aria-label": "\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0633\u0631\u064A",
    style: {
      width: 58,
      height: 32,
      borderRadius: 999,
      border: "none",
      cursor: "pointer",
      position: "relative",
      background: pin ? "var(--money-in-solid)" : "var(--paper-300)",
      transition: "background var(--duration-base)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 4,
      insetInlineStart: pin ? 30 : 4,
      width: 24,
      height: 24,
      borderRadius: "50%",
      background: "#fff",
      boxShadow: "var(--shadow-sm)",
      transition: "inset-inline-start var(--duration-base)"
    }
  })))), /*#__PURE__*/React.createElement(FirstRunWizard, {
    open: wizard,
    onClose: () => setWizard(false),
    onFinish: () => {
      setWizard(false);
      act("جاهز للشغل", "اتظبطت كل حاجة — يومك الأول يبدأ من شاشة البيع.");
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: toast.tone,
    title: toast.t,
    message: toast.m,
    onClose: () => setToast(null)
  })));
}
Object.assign(window, {
  SettingsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/SettingsScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/Sidebar.jsx
try { (() => {
/* Fixed RIGHT-side sidebar (RTL). Exactly 9 items, each icon + label —
   never icon-only. The wordmark sits at the top, the PIN-lock hint at
   the bottom. */
function Sidebar({
  active = "sale",
  booksLocked = false,
  onNavigate,
  onLock
}) {
  return /*#__PURE__*/React.createElement("aside", {
    style: {
      width: "var(--sidebar-width)",
      flex: "none",
      height: "100%",
      background: "var(--surface-brand)",
      color: "var(--text-on-brand)",
      display: "flex",
      flexDirection: "column",
      borderInlineStart: "1px solid var(--indigo-800)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "20px 22px 18px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 38,
      height: 38,
      display: "inline-flex",
      color: "#fff"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 48 48",
    fill: "none"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M11 5.5h17.5L37 14v25.5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3Z",
    fill: "currentColor"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M28.5 5.5 37 14h-6.5a2 2 0 0 1-2-2V5.5Z",
    fill: "#2C376B",
    fillOpacity: "0.5"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "19",
    width: "18",
    height: "2.4",
    rx: "1.2",
    fill: "#2C376B",
    fillOpacity: "0.55"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "25",
    width: "14",
    height: "2.4",
    rx: "1.2",
    fill: "#2C376B",
    fillOpacity: "0.55"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.5",
    y: "32",
    width: "18",
    height: "3.4",
    rx: "1.7",
    fill: "#2C376B"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      lineHeight: 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontWeight: 900,
      fontSize: 26,
      color: "#fff"
    }
  }, "\u064A\u0648\u0645\u064A\u0629"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontSize: 11,
      letterSpacing: "0.18em",
      color: "var(--indigo-200)",
      marginTop: 3
    }
  }, "YOMEYA"))), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      padding: "8px 12px",
      flex: 1,
      overflowY: "auto"
    }
  }, NAV_ITEMS.map(item => /*#__PURE__*/React.createElement(SidebarNavButton, {
    key: item.key,
    item: item,
    on: item.key === active,
    locked: booksLocked && item.key !== "sale",
    onNavigate: onNavigate
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "10px 12px 14px",
      borderTop: "1px solid var(--indigo-800)"
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => onLock && onLock(),
    className: "yk-nav",
    style: {
      width: "100%"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "lock",
    size: 20
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, booksLocked ? "الدفاتر مقفولة" : "اقفل الشاشة"))));
}
function SidebarNavButton({
  item,
  on,
  locked = false,
  onNavigate
}) {
  return /*#__PURE__*/React.createElement("button", {
    onClick: () => onNavigate && onNavigate(item.key),
    className: "yk-nav" + (on ? " yk-nav-on" : "")
  }, /*#__PURE__*/React.createElement("span", {
    className: "yk-nav-bar"
  }), /*#__PURE__*/React.createElement(Icon, {
    name: item.icon,
    size: 22,
    style: {
      flex: "none"
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, item.label), (item.fkey || locked) && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 7,
      flex: "none"
    }
  }, locked && /*#__PURE__*/React.createElement(Icon, {
    name: "lock",
    size: 14,
    style: {
      opacity: 0.6
    }
  }), item.fkey && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontSize: 11,
      fontWeight: 600,
      direction: "ltr",
      padding: "2px 7px",
      borderRadius: 4,
      background: "rgba(255,255,255,0.12)",
      color: "var(--indigo-200)"
    }
  }, item.fkey)));
}
Object.assign(window, {
  Sidebar
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/Sidebar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/SuppliersScreen.jsx
try { (() => {
/* الموردون والمشتريات — "أنا عليّ كام لمين؟ ودخّلت إيه؟"
   Supplier balances with "ادفع له", plus the purchase-invoice log. */
function SuppliersScreen() {
  const {
    LedgerCard,
    StatCard,
    Button,
    MoneyAmount,
    Badge,
    Toast
  } = window.YomeyaDesignSystem_0000dd;
  const [suppliers, setSuppliers] = React.useState([{
    name: "مخزن النور للجملة",
    phone: "0100 700 1122",
    balance: 8750
  }, {
    name: "شركة الدلتا للمنظفات",
    phone: "0112 440 9087",
    balance: 2300
  }, {
    name: "معرض السلام للأواني",
    phone: "0101 220 5566",
    balance: 0
  }]);
  const [toast, setToast] = React.useState(null);
  const [addingSup, setAddingSup] = React.useState(false);
  const [addingInv, setAddingInv] = React.useState(false);
  const [purchases, setPurchases] = React.useState([{
    num: 144,
    sup: "مخزن النور للجملة",
    when: "النهارده 11:20ص",
    total: 5400,
    paid: 2000
  }, {
    num: 143,
    sup: "شركة الدلتا للمنظفات",
    when: "امبارح 6:40م",
    total: 2300,
    paid: 0
  }, {
    num: 142,
    sup: "مخزن النور للجملة",
    when: "3 يونيو",
    total: 7150,
    paid: 7150
  }, {
    num: 141,
    sup: "معرض السلام للأواني",
    when: "1 يونيو",
    total: 3900,
    paid: 3900
  }]);
  const totalOwed = suppliers.reduce((s, x) => s + x.balance, 0);
  const act = (title, message) => {
    setToast({
      title,
      message
    });
    clearTimeout(pay._t);
    pay._t = setTimeout(() => setToast(null), 3000);
  };
  const pay = name => {
    setSuppliers(prev => prev.map(s => s.name === name ? {
      ...s,
      balance: 0
    } : s));
    act("اتسجلت الدفعة", "الفلوس خرجت من الخزنة، ودفتر المورد اتصفّى.");
  };
  const payBadge = p => {
    if (p.paid >= p.total) return /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "\u0645\u062F\u0641\u0648\u0639\u0629");
    if (p.paid > 0) return /*#__PURE__*/React.createElement(Badge, {
      tone: "warn"
    }, "\u062C\u0632\u0626\u064A \u2014 \u0628\u0627\u0642\u064A ", (p.total - p.paid).toLocaleString("en-US"));
    return /*#__PURE__*/React.createElement(Badge, {
      tone: "danger"
    }, "\u0639\u0644\u0649 \u0627\u0644\u062D\u0633\u0627\u0628");
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "360px 1fr",
      gap: 16,
      padding: 24,
      height: "100%",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      minHeight: 0
    }
  }, /*#__PURE__*/React.createElement(StatCard, {
    label: "\u0627\u0646\u062A \u0639\u0644\u064A\u0643 \u0644\u0644\u0645\u0648\u0631\u062F\u064A\u0646",
    value: totalOwed,
    money: true,
    tone: "neutral",
    sub: "\u0627\u0644\u0644\u064A \u062A\u062F\u0641\u0639\u0647 \u0628\u064A\u062A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u062E\u0632\u0646\u0629"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowY: "auto",
      display: "flex",
      flexDirection: "column",
      gap: 10,
      paddingInlineEnd: 4
    }
  }, suppliers.map(s => /*#__PURE__*/React.createElement(LedgerCard, {
    key: s.name,
    name: s.name,
    balance: s.balance,
    type: "supplier",
    phone: s.phone,
    onAction: () => pay(s.name)
  }))), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "truck",
      size: 20
    }),
    onClick: () => setAddingSup(true)
  }, "\u0645\u0648\u0631\u062F \u062C\u062F\u064A\u062F")), /*#__PURE__*/React.createElement(Panel, {
    title: "\u0641\u0648\u0627\u062A\u064A\u0631 \u0627\u0644\u0634\u0631\u0627\u0621",
    icon: "package-plus",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "sm",
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "plus",
        size: 18
      }),
      onClick: () => setAddingInv(true)
    }, "\u0641\u0627\u062A\u0648\u0631\u0629 \u0634\u0631\u0627\u0621 \u062C\u062F\u064A\u062F\u0629")
  }, /*#__PURE__*/React.createElement(Tbl, {
    cols: [{
      label: "#",
      width: "56px",
      align: "center"
    }, {
      label: "المورد",
      width: "1fr"
    }, {
      label: "التاريخ",
      width: "140px"
    }, {
      label: "الإجمالي",
      width: "120px",
      align: "center"
    }, {
      label: "الدفع",
      width: "180px"
    }],
    rows: purchases.map(p => [/*#__PURE__*/React.createElement(Num, {
      color: "var(--text-subtle)",
      weight: 500
    }, p.num), /*#__PURE__*/React.createElement("span", {
      title: p.sup,
      style: {
        fontWeight: 600,
        color: "var(--text-strong)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      }
    }, p.sup), /*#__PURE__*/React.createElement("span", {
      style: {
        color: "var(--text-subtle)",
        fontSize: "var(--text-sm)",
        whiteSpace: "nowrap"
      }
    }, p.when), /*#__PURE__*/React.createElement(MoneyAmount, {
      value: p.total,
      size: "sm",
      weight: 700
    }), payBadge(p)])
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 14,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, "\u0643\u0644 \u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u062A\u062D\u062F\u0651\u062B \u0627\u0644\u0643\u0645\u064A\u0629 \u0648\u0645\u062A\u0648\u0633\u0637 \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0635\u0646\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u2014 \u0648\u0636\u0639 \u0627\u0644\u0625\u062F\u062E\u0627\u0644 \u0627\u0644\u0633\u0631\u064A\u0639: \u0635\u0646\u0641 \u2190 \u0643\u0645\u064A\u0629 \u2190 \u0633\u0639\u0631 \u2190 Enter.")), /*#__PURE__*/React.createElement(NewPersonModal, {
    open: addingSup,
    kind: "supplier",
    onClose: () => setAddingSup(false),
    onSave: ({
      name,
      phone
    }) => {
      setSuppliers(prev => [...prev, {
        name,
        phone,
        balance: 0
      }]);
      setAddingSup(false);
      act("اتسجل المورد", `«${name}» بقى له دفتر — سجّل أول فاتورة شراء عليه.`);
    }
  }), /*#__PURE__*/React.createElement(NewPurchaseModal, {
    open: addingInv,
    suppliers: suppliers,
    onClose: () => setAddingInv(false),
    onSave: ({
      sup,
      total,
      paid
    }) => {
      const credit = total - paid;
      setPurchases(prev => [{
        num: Math.max(...prev.map(p => p.num)) + 1,
        sup,
        when: "النهارده دلوقتي",
        total,
        paid
      }, ...prev]);
      if (credit > 0) setSuppliers(prev => prev.map(s => s.name === sup ? {
        ...s,
        balance: s.balance + credit
      } : s));
      setAddingInv(false);
      act("اتسجلت فاتورة الشراء", credit > 0 ? `المخزون اتحدث — واتسجل عليك ${credit.toLocaleString("en-US")} ج.م للمورد.` : "المخزون والتكلفة اتحدثوا — والفاتورة مدفوعة بالكامل.");
    }
  }), toast && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      insetInlineStart: 24,
      bottom: 24,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "success",
    title: toast.title,
    message: toast.message,
    onClose: () => setToast(null)
  })));
}

/* فاتورة شراء جديدة — مورد + إجمالي + المدفوع دلوقتي؛
   الباقي بيتسجل على الحساب تلقائيًا. */
function NewPurchaseModal({
  open,
  suppliers = [],
  onClose,
  onSave
}) {
  const {
    Input,
    Button,
    Badge,
    MoneyAmount
  } = window.YomeyaDesignSystem_0000dd;
  const [sup, setSup] = React.useState(suppliers[0] ? suppliers[0].name : "");
  const [total, setTotal] = React.useState("");
  const [paid, setPaid] = React.useState("");
  const n = v => parseFloat(String(v).replace(/,/g, "")) || 0;
  const t = n(total);
  const p = Math.min(n(paid), t);
  const credit = t - p;
  const save = () => {
    if (!t || !sup) return;
    onSave({
      sup,
      total: t,
      paid: p
    });
    setTotal("");
    setPaid("");
  };
  return /*#__PURE__*/React.createElement(Modal, {
    open: open,
    onClose: onClose,
    title: "\u0641\u0627\u062A\u0648\u0631\u0629 \u0634\u0631\u0627\u0621 \u062C\u062F\u064A\u062F\u0629",
    icon: "package-plus",
    width: 560,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "lg",
      onClick: onClose,
      style: {
        flex: 1
      }
    }, "\u0625\u0644\u063A\u0627\u0621"), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      disabled: !t || !sup,
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "check",
        size: 20
      }),
      onClick: save,
      style: {
        flex: 2
      }
    }, "\u0633\u062C\u0651\u0644 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629"))
  }, /*#__PURE__*/React.createElement(ModalBody, null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FieldLabel, null, "\u0627\u0644\u0645\u0648\u0631\u062F"), /*#__PURE__*/React.createElement(ChipGroup, {
    options: suppliers.map(s => s.name),
    value: sup,
    onChange: setSup
  })), /*#__PURE__*/React.createElement(FormGrid, null, /*#__PURE__*/React.createElement(Input, {
    label: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: total,
    onChange: e => setTotal(e.target.value),
    autoFocus: true
  }), /*#__PURE__*/React.createElement(Input, {
    label: "\u062F\u0641\u0639\u062A \u0645\u0646\u0647\u0627 \u062F\u0644\u0648\u0642\u062A\u064A",
    numeric: true,
    suffix: "\u062C.\u0645",
    placeholder: "0.00",
    value: paid,
    onChange: e => setPaid(e.target.value)
  })), t > 0 && (credit > 0 ? /*#__PURE__*/React.createElement(Callout, {
    tone: "out",
    right: /*#__PURE__*/React.createElement(MoneyAmount, {
      value: credit,
      tone: "out",
      size: "md"
    })
  }, "\u0647\u064A\u062A\u0633\u062C\u0644 \u0639\u0644\u064A\u0643 \u0644\u0644\u0645\u0648\u0631\u062F") : /*#__PURE__*/React.createElement(Callout, {
    tone: "in",
    icon: "check"
  }, "\u0645\u062F\u0641\u0648\u0639\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u2014 \u0647\u062A\u062A\u062E\u0635\u0645 \u0645\u0646 \u0627\u0644\u062E\u0632\u0646\u0629.")), /*#__PURE__*/React.createElement(ModalNote, null, "\u0627\u0644\u0623\u0635\u0646\u0627\u0641 \u0648\u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0628\u062A\u062A\u0633\u062C\u0644 \u062C\u0648\u0651\u0627 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u2014 \u0648\u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0648\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0628\u064A\u062A\u062D\u062F\u062B\u0648\u0627 \u0644\u0648\u062D\u062F\u0647\u0645.")));
}
Object.assign(window, {
  SuppliersScreen,
  NewPurchaseModal
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/SuppliersScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/TopBar.jsx
try { (() => {
/* Top bar: screen title (the screen's question), live drawer balance,
   backup pill, and the current time. */
function TopBar({
  title = "البيع",
  question,
  drawer = 3240
}) {
  const {
    BackupPill,
    MoneyAmount
  } = window.YomeyaDesignSystem_0000dd;
  return /*#__PURE__*/React.createElement("header", {
    style: {
      height: "var(--topbar-height)",
      flex: "none",
      background: "var(--surface-card)",
      borderBottom: "1px solid var(--border-subtle)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 24px",
      gap: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  }, title), question && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, question)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "8px 16px",
      background: "var(--money-in-wash)",
      border: "1px solid var(--money-in-border)",
      borderRadius: "var(--radius-md)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "wallet",
    size: 20,
    color: "var(--money-in)"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u062F\u0631\u062C"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: drawer,
    tone: "in",
    size: "md",
    weight: 700
  })), /*#__PURE__*/React.createElement(BackupPill, {
    status: "ok",
    time: "\u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647 10:42\u0645"
  })));
}
Object.assign(window, {
  TopBar
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/TopBar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/lib.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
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
    sm: {
      height: "var(--control-sm)",
      padding: "0 16px",
      font: "15px",
      radius: "var(--radius-md)"
    },
    md: {
      height: "var(--control-md)",
      padding: "0 22px",
      font: "17px",
      radius: "var(--radius-md)"
    },
    lg: {
      height: "var(--control-lg)",
      padding: "0 28px",
      font: "19px",
      radius: "var(--radius-md)"
    }
  };
  const s = sizes[size] || sizes.md;
  const palettes = {
    primary: {
      bg: "var(--brand)",
      bgHover: "var(--brand-hover)",
      bgActive: "var(--brand-active)",
      fg: "var(--text-on-brand)",
      border: "transparent"
    },
    secondary: {
      bg: "var(--surface-card)",
      bgHover: "var(--paper-200)",
      bgActive: "var(--paper-300)",
      fg: "var(--text-body)",
      border: "var(--border-default)"
    },
    ghost: {
      bg: "transparent",
      bgHover: "var(--brand-wash)",
      bgActive: "var(--brand-tint)",
      fg: "var(--brand)",
      border: "transparent"
    },
    success: {
      bg: "var(--money-in-solid)",
      bgHover: "var(--green-700)",
      bgActive: "var(--green-800)",
      fg: "#fff",
      border: "transparent"
    },
    danger: {
      bg: "var(--money-out-solid)",
      bgHover: "var(--red-700)",
      bgActive: "var(--red-800)",
      fg: "#fff",
      border: "transparent"
    }
  };
  const p = palettes[variant] || palettes.primary;
  const bg = disabled ? "var(--paper-200)" : active ? p.bgActive : hover ? p.bgHover : p.bg;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    disabled: disabled,
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false);
      setActive(false);
    },
    onMouseDown: () => setActive(true),
    onMouseUp: () => setActive(false),
    style: {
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
      ...style
    }
  }, rest), icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: "1.25em",
      height: "1.25em"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("span", null, children), fKey && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontSize: "0.78em",
      fontWeight: "var(--weight-semibold)",
      direction: "ltr",
      padding: "2px 7px",
      borderRadius: "var(--radius-sm)",
      background: variant === "secondary" || variant === "ghost" ? "var(--paper-200)" : "rgba(255,255,255,0.18)",
      color: "inherit",
      opacity: 0.92
    }
  }, fKey));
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
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("label", {
    htmlFor: inputId,
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-body)"
    }
  }, label), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      height: "var(--control-md)",
      padding: "0 14px",
      background: focus ? "var(--surface-card)" : restBg,
      border: `${showBorder ? "1.5px" : "1px"} solid ${showBorder ? borderColor : restBorder}`,
      borderRadius: "var(--radius-md)",
      boxShadow: "none",
      transition: "border-color var(--duration-fast), background var(--duration-fast)"
    }
  }, icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 22,
      height: 22,
      color: "var(--text-subtle)",
      flex: "none"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("input", _extends({
    id: inputId,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: {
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
      fontVariantNumeric: numeric ? "tabular-nums lining-nums" : "normal"
    }
  }, rest)), suffix && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)",
      flex: "none"
    }
  }, suffix)), (hint || error) && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: error ? "var(--money-out)" : "var(--text-subtle)"
    }
  }, error || hint));
}

// ===== components/forms/SearchBarcodeInput.jsx =====

/**
 * The single combined search + barcode field that anchors the sale
 * screen. One field for both: type to search items by name, or scan a
 * barcode straight into it. Large, prominent, keyboard-focused.
 */
function SearchBarcodeInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      ...style
    }
  }, /*#__PURE__*/React.createElement(Input, {
    icon: /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "11",
      cy: "11",
      r: "7"
    }), /*#__PURE__*/React.createElement("path", {
      d: "m21 21-4.3-4.3"
    })),
    value: value,
    onChange: onChange,
    prominent: true,
    placeholder: placeholder || "ابحث باسم الصنف أو امسح الباركود…",
    onKeyDown: e => {
      if (e.key === "Enter" && onSubmit) onSubmit(e.currentTarget.value);
    },
    style: {
      width: "100%"
    },
    "aria-label": "\u0628\u062D\u062B \u0623\u0648 \u0628\u0627\u0631\u0643\u0648\u062F"
  }), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: "absolute",
      insetInlineEnd: "14px",
      top: "50%",
      transform: "translateY(-50%)",
      display: "inline-flex",
      color: "var(--text-disabled)",
      pointerEvents: "none"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "22",
    height: "22",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14"
  }))));
}

// ===== components/data-display/MoneyAmount.jsx =====

const SIZES = {
  sm: "var(--text-sm)",
  md: "var(--text-lg)",
  lg: "var(--text-2xl)",
  xl: "var(--text-4xl)"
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
    onBrand: "var(--text-on-brand)"
  };
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(/,/g, "")) || 0;
  const formatted = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const sign = showSign ? n >= 0 ? "+ " : "− " : n < 0 ? "− " : "";
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: SIZES[size] || SIZES.md,
      fontWeight: weight,
      color: colors[tone] || colors.neutral,
      direction: "ltr",
      unicodeBidi: "isolate",
      whiteSpace: "nowrap",
      lineHeight: 1.1,
      ...style
    }
  }, rest), sign, formatted, currency ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "0.62em",
      fontWeight: 600,
      marginInlineStart: "0.35em",
      opacity: 0.85
    }
  }, currency) : null);
}

// ===== components/data-display/Badge.jsx =====

const BADGE_TONES = {
  neutral: {
    bg: "var(--paper-200)",
    fg: "var(--text-body)",
    border: "var(--border-default)"
  },
  brand: {
    bg: "var(--brand-tint)",
    fg: "var(--brand)",
    border: "var(--indigo-200)"
  },
  success: {
    bg: "var(--money-in-tint)",
    fg: "var(--money-in)",
    border: "var(--money-in-border)"
  },
  warn: {
    bg: "var(--warn-tint)",
    fg: "var(--warn)",
    border: "var(--warn-border)"
  },
  danger: {
    bg: "var(--money-out-tint)",
    fg: "var(--money-out)",
    border: "var(--money-out-border)"
  }
};

/**
 * Small status pill. Tones map to the strict color semantics.
 * Use `solid` for higher-emphasis (filled) badges.
 */
function Badge({
  children,
  tone = "neutral",
  solid = false,
  icon = null,
  style = {},
  ...rest
}) {
  const t = BADGE_TONES[tone] || BADGE_TONES.neutral;
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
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
      ...style
    }
  }, rest), icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 14,
      height: 14
    },
    "aria-hidden": "true"
  }, icon), children);
}

/**
 * Debt-aging badge — given the age in days, picks the right tone & copy.
 * 0-7 calm, 8-30 amber, >30 red (overdue) per the brand rule.
 */
function DebtAgeBadge({
  days,
  style = {}
}) {
  let tone = "neutral";
  let label = `${days} يوم`;
  if (days > 30) {
    tone = "danger";
    label = `متأخر ${days} يوم`;
  } else if (days > 7) {
    tone = "warn";
    label = `${days} يوم`;
  }
  return /*#__PURE__*/React.createElement(Badge, {
    tone: tone,
    style: style
  }, label);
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
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      background: "var(--surface-card)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-sm)",
      padding: "18px 20px",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px"
    }
  }, icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 18,
      height: 18,
      color: "var(--text-subtle)"
    },
    "aria-hidden": "true"
  }, icon), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)"
    }
  }, label)), money ? /*#__PURE__*/React.createElement(MoneyAmount, {
    value: value,
    tone: tone,
    size: "lg"
  }) : /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-2xl)",
      fontWeight: 700,
      color: tone === "in" ? "var(--money-in)" : tone === "out" ? "var(--money-out)" : "var(--text-strong)",
      lineHeight: 1.1
    }
  }, value), sub && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)"
    }
  }, sub));
}

// ===== components/feedback/Toast.jsx =====

const TOAST_TONES = {
  success: {
    bar: "var(--money-in-solid)",
    icon: "var(--money-in)",
    wash: "var(--money-in-wash)"
  },
  warn: {
    bar: "var(--warn-solid)",
    icon: "var(--warn)",
    wash: "var(--warn-wash)"
  },
  danger: {
    bar: "var(--money-out-solid)",
    icon: "var(--money-out)",
    wash: "var(--money-out-wash)"
  },
  info: {
    bar: "var(--brand)",
    icon: "var(--brand)",
    wash: "var(--brand-wash)"
  }
};

/**
 * Non-blocking toast. Warm card with a leading semantic bar. Used for
 * gentle, reassuring messages — never modal, never alarming.
 */
function Toast({
  title,
  message,
  tone = "info",
  icon = null,
  onClose,
  action = null,
  style = {}
}) {
  const t = TOAST_TONES[tone] || TOAST_TONES.info;
  return /*#__PURE__*/React.createElement("div", {
    role: "status",
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      width: 24,
      height: 24,
      color: t.icon,
      flex: "none",
      marginTop: 1
    },
    "aria-hidden": "true"
  }, icon || /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 8v5M12 16.5h.01"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, title), message && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)",
      marginTop: title ? 2 : 0,
      lineHeight: 1.5
    }
  }, message), action && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, action)), onClose && /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    "aria-label": "\u0625\u063A\u0644\u0627\u0642",
    style: {
      flex: "none",
      border: "none",
      background: "transparent",
      cursor: "pointer",
      color: "var(--text-subtle)",
      padding: 2,
      display: "inline-flex"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M18 6 6 18M6 6l12 12"
  }))));
}

// ===== components/feedback/EmptyState.jsx =====

/**
 * Empty state — the brand rule: one reassuring sentence + one clear CTA.
 * The icon sits in a calm tinted disc. Day one is the battle.
 */
function EmptyState({
  icon = null,
  title,
  message,
  action = null,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center",
      gap: "14px",
      padding: "48px 32px",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 72,
      height: 72,
      borderRadius: "var(--radius-full)",
      background: "var(--brand-wash)",
      color: "var(--brand)"
    },
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 34,
      height: 34,
      display: "inline-flex"
    }
  }, icon || /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 3v6h6"
  })))), title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, title), message && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-muted)",
      maxWidth: 420,
      lineHeight: 1.6
    }
  }, message), action && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, action));
}

// ===== components/feedback/BackupPill.jsx =====

/**
 * Backup status pill — the persistent reassurance element. "✅ آخر نسخة"
 * uses the one sanctioned emoji (a status glyph, not decoration).
 * States: ok (calm green), syncing (amber), stale (red nudge).
 */
function BackupPill({
  status = "ok",
  time = "النهارده 10:42م",
  style = {}
}) {
  const map = {
    ok: {
      glyph: "✅",
      label: "آخر نسخة",
      bg: "var(--money-in-wash)",
      fg: "var(--money-in)",
      border: "var(--money-in-border)"
    },
    syncing: {
      glyph: "↻",
      label: "بيتحفظ",
      bg: "var(--warn-wash)",
      fg: "var(--warn)",
      border: "var(--warn-border)"
    },
    stale: {
      glyph: "⚠️",
      label: "محتاج نسخة",
      bg: "var(--money-out-wash)",
      fg: "var(--money-out)",
      border: "var(--money-out-border)"
    }
  };
  const s = map[status] || map.ok;
  return /*#__PURE__*/React.createElement("span", {
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      fontSize: "1em",
      lineHeight: 1
    }
  }, s.glyph), /*#__PURE__*/React.createElement("span", null, s.label, ":"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontWeight: "var(--weight-medium)",
      color: "var(--text-body)"
    }
  }, time));
}

// ===== components/pos/InvoiceTable.jsx =====

const cell = {
  padding: "0 14px",
  fontFamily: "var(--font-ui)",
  fontSize: "var(--text-md)",
  color: "var(--text-body)"
};
const num = {
  fontFamily: "var(--font-number)",
  fontVariantNumeric: "tabular-nums lining-nums",
  direction: "ltr",
  textAlign: "center"
};

/**
 * Dense invoice line table for the sale screen. RTL columns:
 * # · الصنف · الكمية · السعر · الإجمالي. The current row is highlighted
 * with an indigo wash + a leading accent border. Rows are striped.
 */
function InvoiceTable({
  rows = [],
  activeIndex = 0,
  onRowClick,
  style = {}
}) {
  const th = {
    ...cell,
    fontSize: "var(--text-sm)",
    fontWeight: "var(--weight-bold)",
    color: "var(--text-muted)",
    height: 44,
    display: "flex",
    alignItems: "center"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)",
      overflow: "hidden",
      background: "var(--surface-card)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "56px 1fr 96px 132px 148px",
      background: "var(--surface-sunken)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "#"), /*#__PURE__*/React.createElement("span", {
    style: th
  }, "\u0627\u0644\u0635\u0646\u0641"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0643\u0645\u064A\u0629"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0633\u0639\u0631"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...th,
      justifyContent: "center"
    }
  }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A")), rows.map((r, i) => {
    const active = i === activeIndex;
    const lineTotal = (r.qty || 0) * (r.price || 0);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      onClick: () => onRowClick && onRowClick(i),
      style: {
        display: "grid",
        gridTemplateColumns: "56px 1fr 96px 132px 148px",
        alignItems: "center",
        height: 56,
        cursor: onRowClick ? "pointer" : "default",
        background: active ? "var(--row-active)" : i % 2 ? "var(--row-stripe)" : "var(--surface-card)",
        boxShadow: active ? "inset 3px 0 0 0 var(--brand)" : "none",
        borderBottom: i < rows.length - 1 ? "1px solid var(--border-subtle)" : "none"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        color: "var(--text-subtle)"
      }
    }, i + 1), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        fontWeight: active ? "var(--weight-semibold)" : "var(--weight-regular)",
        color: "var(--text-strong)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      }
    }, r.name, r.note && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "var(--text-xs)",
        color: "var(--text-subtle)",
        marginInlineStart: 8
      }
    }, r.note)), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        fontWeight: 600
      }
    }, r.qty), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num
      }
    }, (r.price || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        ...cell,
        ...num,
        fontWeight: 700,
        color: "var(--text-strong)"
      }
    }, lineTotal.toLocaleString("en-US", {
      minimumFractionDigits: 2
    })));
  }));
}

// ===== components/pos/TotalPanel.jsx =====

/**
 * The giant total panel — money is the hero, readable from 2 meters.
 * Ink-brand surface, 56px total, with item count and optional discount.
 */
function TotalPanel({
  total = 0,
  itemCount = 0,
  discount = 0,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--brand)",
      borderRadius: "var(--radius-lg)",
      padding: "20px 26px",
      color: "var(--text-on-brand)",
      boxShadow: "var(--shadow-md)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      opacity: 0.82
    }
  }, "\u0639\u062F\u062F \u0627\u0644\u0623\u0635\u0646\u0627\u0641: ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontWeight: 700
    }
  }, itemCount)), discount > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      opacity: 0.82
    }
  }, "\u062E\u0635\u0645: ", /*#__PURE__*/React.createElement(MoneyAmount, {
    value: discount,
    tone: "onBrand",
    size: "sm",
    weight: 700
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-end"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: "var(--weight-bold)"
    }
  }, "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: total,
    tone: "onBrand",
    size: "xl",
    weight: 800
  })));
}

// ===== components/pos/QuickGrid.jsx =====

/**
 * Top-12 quick-grid of best-selling item tiles. Each tile is a large
 * tap target showing the item name + price. Auto-sorted by the caller.
 */
function QuickGrid({
  items = [],
  columns = 2,
  onPick,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gap: "10px",
      ...style
    }
  }, items.map((it, i) => /*#__PURE__*/React.createElement(QuickTile, {
    key: i,
    item: it,
    onPick: onPick
  })));
}
function QuickTile({
  item,
  onPick
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    title: item.name,
    onClick: () => onPick && onPick(item),
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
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
      transition: "background var(--duration-fast), border-color var(--duration-fast)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)",
      lineHeight: 1.3,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, item.name), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      color: "var(--brand)"
    }
  }, (item.price || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "0.7em",
      marginInlineStart: 4,
      opacity: 0.8
    }
  }, "\u062C.\u0645")));
}

// ===== components/pos/VariantPicker.jsx =====

/**
 * Size × color variant grid with per-cell stock counts — for "model"
 * items (e.g. an abaya in sizes/colors). Rows = sizes, columns = colors.
 * Zero-stock cells are dimmed; low stock shows amber. Pick by click.
 */
function VariantPicker({
  sizes = [],
  colors = [],
  stock = {},
  lowAt = 2,
  onPick,
  style = {}
}) {
  const head = {
    fontFamily: "var(--font-ui)",
    fontSize: "var(--text-sm)",
    fontWeight: "var(--weight-bold)",
    color: "var(--text-muted)",
    textAlign: "center",
    padding: "8px 6px"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "inline-block",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)",
      overflow: "hidden",
      background: "var(--surface-card)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      borderCollapse: "collapse"
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: "var(--surface-sunken)"
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      ...head,
      borderInlineEnd: "1px solid var(--border-subtle)"
    }
  }, "\u0627\u0644\u0645\u0642\u0627\u0633 \\ \u0627\u0644\u0644\u0648\u0646"), colors.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.name,
    style: head
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6
    }
  }, c.swatch && /*#__PURE__*/React.createElement("span", {
    style: {
      width: 14,
      height: 14,
      borderRadius: "50%",
      background: c.swatch,
      border: "1px solid rgba(0,0,0,0.15)"
    }
  }), c.name))))), /*#__PURE__*/React.createElement("tbody", null, sizes.map(sz => /*#__PURE__*/React.createElement("tr", {
    key: sz
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      ...head,
      background: "var(--surface-sunken)",
      borderInlineEnd: "1px solid var(--border-subtle)",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, sz), colors.map(c => {
    const qty = stock[`${sz}|${c.name}`] ?? 0;
    const out = qty <= 0;
    const low = !out && qty <= lowAt;
    return /*#__PURE__*/React.createElement("td", {
      key: c.name,
      style: {
        borderTop: "1px solid var(--border-subtle)",
        borderInlineStart: "1px solid var(--border-subtle)",
        padding: 0
      }
    }, /*#__PURE__*/React.createElement(Cell, {
      qty: qty,
      out: out,
      low: low,
      onPick: () => !out && onPick && onPick(sz, c.name)
    }));
  }))))));
}
function Cell({
  qty,
  out,
  low,
  onPick
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    disabled: out,
    onClick: onPick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      width: 76,
      height: 56,
      border: "none",
      cursor: out ? "not-allowed" : "pointer",
      background: out ? "var(--paper-200)" : low ? "var(--warn-wash)" : hover ? "var(--brand-wash)" : "var(--surface-card)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: out ? "var(--text-disabled)" : low ? "var(--warn)" : "var(--text-strong)"
    }
  }, out ? "—" : qty), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: 11,
      color: out ? "var(--text-disabled)" : "var(--text-subtle)"
    }
  }, out ? "خلص" : "قطعة"));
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
  type = "customer",
  // "customer" (ليك) | "supplier" (عليك)
  ageDays = 0,
  phone = null,
  lastNote = null,
  onAction,
  style = {}
}) {
  const isCustomer = type === "customer";
  const relation = isCustomer ? "ليك عند" : "عليك لـ";
  const actionLabel = isCustomer ? "سدّد" : "ادفع له";
  const settled = balance <= 0;
  return /*#__PURE__*/React.createElement("div", {
    style: {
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
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "12px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 46,
      height: 46,
      borderRadius: "var(--radius-full)",
      background: "var(--brand-tint)",
      color: "var(--brand)",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      flex: "none"
    }
  }, String(name || "?").trim().charAt(0)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, name), phone && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-number)",
      direction: "ltr",
      textAlign: "right",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)"
    }
  }, phone)), settled ? /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "\u0645\u0633\u062F\u062F") : isCustomer && ageDays > 0 ? /*#__PURE__*/React.createElement(DebtAgeBadge, {
    days: ageDays
  }) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      paddingTop: 4,
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-muted)"
    }
  }, relation, " ", name), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: balance,
    tone: settled ? "in" : "out",
    size: "lg"
  })), !settled && /*#__PURE__*/React.createElement(Button, {
    variant: isCustomer ? "success" : "primary",
    size: "sm",
    onClick: onAction
  }, actionLabel)), lastNote && /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)"
    }
  }, lastNote));
}

// ===== components/pos/PaymentModal.jsx =====

/**
 * Cash payment modal — "استلمت كام؟". The owner enters what the customer
 * handed over; the system computes the change ("الباقي"). Quick-amount
 * chips speed up the common cases. Calm, single-purpose, keyboard-friendly.
 */
function PaymentModal({
  total = 0,
  open = true,
  onConfirm,
  onClose,
  style = {}
}) {
  const [received, setReceived] = React.useState("");
  // فاضية = الزبون دفع بالظبط — Enter بتقفل البيعة على طول
  const exact = String(received).trim() === "";
  const r = exact ? total : parseFloat(String(received).replace(/,/g, "")) || 0;
  const change = r - total;
  const enough = r >= total;
  const confirm = () => {
    if (enough && onConfirm) onConfirm({
      received: r,
      change
    });
  };
  const quick = React.useMemo(() => {
    const opts = new Set([total]);
    [50, 100, 200, 500].forEach(b => {
      if (b >= total) opts.add(b);
    });
    opts.add(Math.ceil(total / 50) * 50);
    return [...opts].filter(v => v > 0).sort((a, b) => a - b).slice(0, 4);
  }, [total]);
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    role: "dialog",
    "aria-modal": "true",
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(28,22,12,0.42)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      ...style
    },
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width: 460,
      maxWidth: "92vw",
      background: "var(--surface-card)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-modal)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 24px 16px",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-2xl)",
      fontWeight: "var(--weight-bold)",
      color: "var(--text-strong)"
    }
  }, "\u0627\u0633\u062A\u0644\u0645\u062A \u0643\u0627\u0645\u061F"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u0645\u0637\u0644\u0648\u0628"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: total,
    size: "md",
    weight: 700
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 24px",
      display: "flex",
      flexDirection: "column",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      height: 64,
      padding: "0 18px",
      background: "var(--surface-raised)",
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-md)",
      boxShadow: "var(--shadow-inset)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      color: "var(--text-muted)"
    }
  }, "\u0627\u0644\u0645\u0633\u062A\u0644\u0645"), /*#__PURE__*/React.createElement("input", {
    autoFocus: true,
    inputMode: "decimal",
    value: received,
    onChange: e => setReceived(e.target.value),
    onKeyDown: e => {
      if (e.key === "Enter") confirm();
    },
    placeholder: total.toLocaleString("en-US", {
      minimumFractionDigits: 2
    }),
    style: {
      border: "none",
      outline: "none",
      background: "transparent",
      textAlign: "left",
      direction: "ltr",
      width: 180,
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-2xl)",
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xs)",
      color: "var(--text-subtle)",
      marginTop: -8
    }
  }, "\u0633\u064A\u0628\u0647\u0627 \u0641\u0627\u0636\u064A\u0629 \u0644\u0648 \u0627\u0644\u0632\u0628\u0648\u0646 \u062F\u0641\u0639 \u0628\u0627\u0644\u0638\u0628\u0637 \u2014 Enter \u0628\u062A\u0642\u0641\u0644 \u0627\u0644\u0628\u064A\u0639\u0629."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap: 8
    }
  }, quick.map(v => /*#__PURE__*/React.createElement("button", {
    key: v,
    onClick: () => setReceived(String(v)),
    style: {
      height: 44,
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-sm)",
      background: "var(--surface-card)",
      cursor: "pointer",
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      color: "var(--text-body)"
    }
  }, v.toLocaleString("en-US")))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "14px 18px",
      borderRadius: "var(--radius-md)",
      background: enough ? "var(--money-in-wash)" : "var(--money-out-wash)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: enough ? "var(--money-in)" : "var(--money-out)"
    }
  }, exact ? "مظبوط — مفيش باقي" : enough ? "الباقي للزبون" : "ناقص"), /*#__PURE__*/React.createElement(MoneyAmount, {
    value: Math.abs(change),
    tone: enough ? "in" : "out",
    size: "lg"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      padding: "0 24px 22px"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "lg",
    onClick: onClose,
    style: {
      flex: 1
    }
  }, "\u0631\u062C\u0648\u0639"), /*#__PURE__*/React.createElement(Button, {
    variant: "success",
    size: "lg",
    fKey: "Enter",
    disabled: !enough,
    onClick: confirm,
    style: {
      flex: 2
    }
  }, "\u062A\u0645\u0627\u0645 \u0627\u0644\u0628\u064A\u0639\u0629"))));
}
window.YomeyaDesignSystem_0000dd = {
  Button,
  Input,
  SearchBarcodeInput,
  MoneyAmount,
  Badge,
  DebtAgeBadge,
  StatCard,
  Toast,
  EmptyState,
  BackupPill,
  InvoiceTable,
  TotalPanel,
  QuickGrid,
  VariantPicker,
  LedgerCard,
  PaymentModal
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/lib.jsx", error: String((e && e.message) || e) }); }

// ui_kits/yomeya-pos/shared.jsx
try { (() => {
/* Shared helpers for the Yomeya POS UI kit. Assigned to window so each
   text/babel script can use them. */

// Lucide icon that survives React re-renders.
function Icon({
  name,
  size = 22,
  color,
  strokeWidth = 1.9,
  style = {}
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current && window.lucide) {
      ref.current.innerHTML = "";
      const i = document.createElement("i");
      i.setAttribute("data-lucide", name);
      ref.current.appendChild(i);
      window.lucide.createIcons({
        attrs: {
          width: size,
          height: size,
          "stroke-width": strokeWidth
        }
      });
    }
  });
  return /*#__PURE__*/React.createElement("span", {
    ref: ref,
    "aria-hidden": "true",
    style: {
      display: "inline-flex",
      color,
      ...style
    }
  });
}

// Catalog of best-sellers for the quick grid + search.
const YOMEYA_CATALOG = [{
  name: "شاي العروسة 250جم",
  price: 40
}, {
  name: "رز الضحى 1ك",
  price: 135
}, {
  name: "سكر أبيض 1ك",
  price: 38
}, {
  name: "زيت عافية 1ل",
  price: 72
}, {
  name: "مكرونة الملكة 400جم",
  price: 18
}, {
  name: "صابون رابسو",
  price: 26
}, {
  name: "لبن جهينة 1ل",
  price: 44
}, {
  name: "جبنة بيضا 1ك",
  price: 95
}, {
  name: "بيض طبق",
  price: 165
}, {
  name: "دقيق فاخر 1ك",
  price: 29
}, {
  name: "شيبسي كبير",
  price: 15
}, {
  name: "مياه حياة 1.5ل",
  price: 12
}];
const NAV_ITEMS = [{
  key: "sale",
  label: "البيع",
  icon: "shopping-cart"
}, {
  key: "inventory",
  label: "الأصناف والمخزون",
  icon: "package"
}, {
  key: "customers",
  label: "دفتر العملاء",
  icon: "notebook-tabs"
}, {
  key: "suppliers",
  label: "الموردون",
  icon: "truck"
}, {
  key: "expenses",
  label: "المصروفات",
  icon: "receipt-text"
}, {
  key: "drawer",
  label: "الخزنة",
  icon: "wallet"
}, {
  key: "close",
  label: "تقفيل اليومية",
  icon: "moon",
  fkey: "F9"
}, {
  key: "reports",
  label: "التقارير",
  icon: "chart-no-axes-column"
}, {
  key: "settings",
  label: "الإعدادات",
  icon: "settings"
}];

// White card panel with optional header row — the kit's standard container.
function Panel({
  title,
  icon,
  action,
  children,
  style = {},
  bodyStyle = {}
}) {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      background: "var(--surface-card)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-sm)",
      display: "flex",
      flexDirection: "column",
      minHeight: 0,
      ...style
    }
  }, (title || action) && /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      padding: "14px 18px",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 9,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-lg)",
      fontWeight: 700,
      color: "var(--text-strong)"
    }
  }, icon && /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 20,
    color: "var(--text-muted)"
  }), title), action), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "16px 18px",
      flex: 1,
      minHeight: 0,
      overflowY: "auto",
      ...bodyStyle
    }
  }, children));
}

// Light data table on the kit grid. cols: [{label, width, align}], rows: array of arrays of nodes.
function Tbl({
  cols,
  rows,
  activeIndex = -1,
  onRowClick
}) {
  const grid = cols.map(c => c.width || "1fr").join(" ");
  const cellBase = {
    padding: "0 12px",
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    overflow: "hidden"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: grid,
      background: "var(--surface-sunken)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, cols.map((c, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    style: {
      ...cellBase,
      height: 42,
      justifyContent: c.align === "center" ? "center" : c.align === "end" ? "flex-end" : "flex-start",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: 700,
      color: "var(--text-muted)"
    }
  }, c.label))), rows.map((r, ri) => /*#__PURE__*/React.createElement("div", {
    key: ri,
    onClick: () => onRowClick && onRowClick(ri),
    style: {
      display: "grid",
      gridTemplateColumns: grid,
      minHeight: 52,
      cursor: onRowClick ? "pointer" : "default",
      background: ri === activeIndex ? "var(--row-active)" : ri % 2 ? "var(--row-stripe)" : "var(--surface-card)",
      boxShadow: ri === activeIndex ? "inset 3px 0 0 0 var(--brand)" : "none",
      borderBottom: ri < rows.length - 1 ? "1px solid var(--border-subtle)" : "none"
    }
  }, r.map((cell, ci) => /*#__PURE__*/React.createElement("span", {
    key: ci,
    style: {
      ...cellBase,
      justifyContent: cols[ci].align === "center" ? "center" : cols[ci].align === "end" ? "flex-end" : "flex-start",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      color: "var(--text-body)"
    }
  }, cell)))));
}

// Plain quantity / count — tabular Latin figures, LTR.
function Num({
  children,
  size = "var(--text-md)",
  weight = 600,
  color = "var(--text-strong)"
}) {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-number)",
      fontVariantNumeric: "tabular-nums lining-nums",
      direction: "ltr",
      unicodeBidi: "isolate",
      fontSize: size,
      fontWeight: weight,
      color
    }
  }, children);
}

// Modal shell — calm overlay + warm card. Header: icon disc + title (start),
// circular close (end). Body scrolls; footer is separated and holds actions.
function Modal({
  open,
  title,
  icon,
  onClose,
  children,
  footer,
  width = 520
}) {
  React.useEffect(() => {
    if (!open) return;
    const k = e => {
      if (e.key === "Escape") {
        onClose && onClose();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    role: "dialog",
    "aria-modal": "true",
    onClick: onClose,
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(28,22,12,0.42)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      padding: 24
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width,
      maxWidth: "94vw",
      maxHeight: "90vh",
      display: "flex",
      flexDirection: "column",
      background: "var(--surface-card)",
      borderRadius: "var(--radius-lg)",
      boxShadow: "var(--shadow-modal)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      padding: "18px 22px",
      borderBottom: "1px solid var(--border-subtle)",
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-xl)",
      fontWeight: 800,
      color: "var(--text-strong)"
    }
  }, icon && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 38,
      height: 38,
      borderRadius: "var(--radius-md)",
      background: "var(--brand-tint)",
      color: "var(--brand)",
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 20,
    color: "var(--brand)"
  })), title), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    "aria-label": "\u0625\u063A\u0644\u0627\u0642",
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 38,
      height: 38,
      borderRadius: "var(--radius-full)",
      border: "none",
      background: "transparent",
      cursor: "pointer",
      color: "var(--text-subtle)",
      flex: "none",
      transition: "background var(--duration-fast)"
    },
    onMouseEnter: e => e.currentTarget.style.background = "var(--surface-sunken)",
    onMouseLeave: e => e.currentTarget.style.background = "transparent"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 20,
    color: "var(--text-muted)"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 22px",
      flex: 1,
      minHeight: 0,
      overflowY: "auto"
    }
  }, children), footer && /*#__PURE__*/React.createElement("footer", {
    style: {
      display: "flex",
      gap: 12,
      padding: "16px 22px",
      borderTop: "1px solid var(--border-subtle)",
      flex: "none"
    }
  }, footer)));
}

// ---- Shared form building blocks (consistent rhythm across all modals) ----

// Vertical body wrapper.
function ModalBody({
  children,
  gap = 18,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap,
      ...style
    }
  }, children);
}

// Equal-column grid; bottom-aligns fields so uneven label heights stay tidy.
function FormGrid({
  cols = 2,
  children,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
      gap: 14,
      alignItems: "end",
      ...style
    }
  }, children);
}

// A field that spans the whole grid width.
function FieldFull({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: "1 / -1"
    }
  }, children);
}

// Standalone label for non-<Input> controls (chip rows, lists).
function FieldLabel({
  children,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-body)",
      marginBottom: 8,
      ...style
    }
  }, children);
}

// Selectable chip group. options: string[] | {value,label}[].
function ChipGroup({
  options = [],
  value,
  onChange,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      ...style
    }
  }, options.map(o => {
    const val = typeof o === "object" ? o.value : o;
    const label = typeof o === "object" ? o.label : o;
    const on = val === value;
    return /*#__PURE__*/React.createElement("button", {
      key: val,
      onClick: () => onChange && onChange(val),
      style: {
        height: 44,
        padding: "0 16px",
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        border: `1.5px solid ${on ? "var(--brand)" : "var(--border-default)"}`,
        background: on ? "var(--brand-tint)" : "var(--surface-card)",
        color: on ? "var(--brand)" : "var(--text-body)",
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-sm)",
        fontWeight: on ? 700 : 500,
        transition: "background var(--duration-fast), border-color var(--duration-fast)"
      }
    }, label);
  }));
}

// Colored summary box. tone: info|in|out|warn. `right` = optional trailing node.
function Callout({
  tone = "info",
  icon,
  children,
  right,
  style = {}
}) {
  const map = {
    info: {
      bg: "var(--brand-wash)",
      fg: "var(--brand)",
      bd: "var(--indigo-200)"
    },
    in: {
      bg: "var(--money-in-wash)",
      fg: "var(--money-in)",
      bd: "var(--money-in-border)"
    },
    out: {
      bg: "var(--money-out-wash)",
      fg: "var(--money-out)",
      bd: "var(--money-out-border)"
    },
    warn: {
      bg: "var(--warn-wash)",
      fg: "var(--warn)",
      bd: "var(--warn-border)"
    }
  };
  const c = map[tone] || map.info;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: "13px 16px",
      borderRadius: "var(--radius-md)",
      background: c.bg,
      border: `1px solid ${c.bd}`,
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 9,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-md)",
      fontWeight: 700,
      color: c.fg,
      lineHeight: 1.4
    }
  }, icon && /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 18,
    color: c.fg,
    style: {
      flex: "none"
    }
  }), children), right);
}

// Quiet helper note at the foot of a form.
function ModalNote({
  children,
  style = {}
}) {
  return /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontFamily: "var(--font-ui)",
      fontSize: "var(--text-sm)",
      color: "var(--text-subtle)",
      lineHeight: 1.6,
      ...style
    }
  }, children);
}
Object.assign(window, {
  Icon,
  YOMEYA_CATALOG,
  NAV_ITEMS,
  Panel,
  Tbl,
  Num,
  Modal,
  ModalBody,
  FormGrid,
  FieldFull,
  FieldLabel,
  ChipGroup,
  Callout,
  ModalNote
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/yomeya-pos/shared.jsx", error: String((e && e.message) || e) }); }

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.DebtAgeBadge = __ds_scope.DebtAgeBadge;

__ds_ns.MoneyAmount = __ds_scope.MoneyAmount;

__ds_ns.StatCard = __ds_scope.StatCard;

__ds_ns.BackupPill = __ds_scope.BackupPill;

__ds_ns.EmptyState = __ds_scope.EmptyState;

__ds_ns.Toast = __ds_scope.Toast;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.SearchBarcodeInput = __ds_scope.SearchBarcodeInput;

__ds_ns.InvoiceTable = __ds_scope.InvoiceTable;

__ds_ns.LedgerCard = __ds_scope.LedgerCard;

__ds_ns.PaymentModal = __ds_scope.PaymentModal;

__ds_ns.QuickGrid = __ds_scope.QuickGrid;

__ds_ns.TotalPanel = __ds_scope.TotalPanel;

__ds_ns.VariantPicker = __ds_scope.VariantPicker;

})();
