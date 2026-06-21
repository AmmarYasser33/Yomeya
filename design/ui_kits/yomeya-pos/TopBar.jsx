/* Top bar: screen title (the screen's question), live drawer balance,
   backup pill, and the current time. */
function TopBar({ title = "البيع", question, drawer = 3240 }) {
  const { BackupPill, MoneyAmount } = window.YomeyaDesignSystem_0000dd;
  return (
    <header
      style={{
        height: "var(--topbar-height)",
        flex: "none",
        background: "var(--surface-card)",
        borderBottom: "1px solid var(--border-subtle)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        gap: 20,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xl)", fontWeight: 800, color: "var(--text-strong)" }}>{title}</span>
        {question && <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>{question}</span>}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", background: "var(--money-in-wash)", border: "1px solid var(--money-in-border)", borderRadius: "var(--radius-md)" }}>
          <Icon name="wallet" size={20} color="var(--money-in)" />
          <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>الدرج</span>
          <MoneyAmount value={drawer} tone="in" size="md" weight={700} />
        </div>
        <BackupPill status="ok" time="النهارده 10:42م" />
      </div>
    </header>
  );
}

Object.assign(window, { TopBar });
