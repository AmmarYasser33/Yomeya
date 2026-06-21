/* المصروفات — "صرفت إيه على المحل؟"
   Quick entry: amount + category, one tap. Today's list with total.
   "سحب شخصي" is deliberately NOT here — it's its own drawer action. */
function ExpensesScreen() {
  const { Input, Button, StatCard, MoneyAmount, Toast } = window.YomeyaDesignSystem_0000dd;

  const CATS = [
    { key: "إيجار", icon: "home" },
    { key: "كهربا", icon: "zap" },
    { key: "أجور", icon: "hand-coins" },
    { key: "نقل", icon: "truck" },
    { key: "أخرى", icon: "circle-ellipsis" },
  ];
  const [list, setList] = React.useState([
    { cat: "كهربا", note: "فاتورة شهر مايو", amt: 410, when: "النهارده 1:15م" },
    { cat: "نقل", note: "مشوار بضاعة من العتبة", amt: 120, when: "النهارده 9:30ص" },
  ]);
  const [amt, setAmt] = React.useState("");
  const [note, setNote] = React.useState("");
  const [cat, setCat] = React.useState("كهربا");
  const [toast, setToast] = React.useState(null);

  const add = () => {
    const v = parseFloat(String(amt).replace(/,/g, ""));
    if (!v) return;
    setList((prev) => [{ cat, note: note || cat, amt: v, when: "النهارده دلوقتي" }, ...prev]);
    setAmt(""); setNote("");
    setToast(true); clearTimeout(add._t); add._t = setTimeout(() => setToast(null), 2600);
  };
  const today = list.reduce((s, e) => s + e.amt, 0);
  const entered = parseFloat(String(amt).replace(/,/g, "")) || 0;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* quick entry */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Panel title="سجّل مصروف" icon="receipt-text">
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Input label="المبلغ" numeric suffix="ج.م" placeholder="0.00" value={amt} onChange={(e) => setAmt(e.target.value)} />
            <div>
              <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--text-body)", marginBottom: 8 }}>على إيه؟</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {CATS.map((c) => {
                  const on = c.key === cat;
                  return (
                    <button key={c.key} onClick={() => setCat(c.key)} style={{
                      display: "inline-flex", alignItems: "center", gap: 7, height: 42, padding: "0 14px",
                      borderRadius: "var(--radius-md)", cursor: "pointer",
                      border: `1px solid ${on ? "var(--brand)" : "var(--border-default)"}`,
                      background: on ? "var(--brand-tint)" : "var(--surface-card)",
                      color: on ? "var(--brand)" : "var(--text-body)",
                      fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: on ? 700 : 500,
                    }}>
                      <Icon name={c.icon} size={17} color={on ? "var(--brand)" : "var(--text-subtle)"} />
                      {c.key}
                    </button>
                  );
                })}
              </div>
            </div>
            <Input label="ملاحظة (اختياري)" placeholder="فاتورة شهر مايو…" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button variant="primary" fullWidth disabled={!entered} onClick={add} icon={<Icon name="check" size={20} />}>سجّل المصروف</Button>
          </div>
        </Panel>
        <StatCard label="مصروفات النهارده" value={today} money tone="neutral" sub="بتتخصم من الخزنة أول بأول" />
      </div>

      {/* today's list */}
      <Panel title="مصروفات اليوم" icon="list">
        <Tbl
          cols={[
            { label: "الوقت", width: "150px" },
            { label: "التصنيف", width: "130px" },
            { label: "البيان", width: "1fr" },
            { label: "المبلغ", width: "150px", align: "center" },
          ]}
          rows={list.map((e) => [
            <span style={{ color: "var(--text-subtle)", fontSize: "var(--text-sm)" }}>{e.when}</span>,
            <span style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 600, color: "var(--text-strong)" }}>
              <Icon name={(CATS.find((c) => c.key === e.cat) || CATS[4]).icon} size={17} color="var(--text-subtle)" />
              {e.cat}
            </span>,
            <span>{e.note}</span>,
            <MoneyAmount value={e.amt} tone="out" size="sm" showSign={false} />,
          ])}
        />
      </Panel>

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="success" title="اتسجل المصروف" message="اتخصم من الخزنة وهيظهر في تقفيلة النهارده." onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { ExpensesScreen });
