import React from "react";

/**
 * Yomeya text input. Large (48px), warm, with optional leading icon,
 * label, hint and error. Numeric inputs switch to the tabular font.
 */
export function Input({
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
