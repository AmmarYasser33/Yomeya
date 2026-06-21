/* تقفيل اليومية — "اليوم ده طلع إيه؟"
   The closing ritual: 3 steps, under 5 minutes, ends with the day's
   answer and an automatic backup. Differences recorded بلا لوم. */
function DayCloseScreen() {
  const { Button, Input, MoneyAmount, StatCard, Badge, BackupPill } = window.YomeyaDesignSystem_0000dd;

  const expected = 3240;
  const [step, setStep] = React.useState(0);
  const [counted, setCounted] = React.useState("");
  const [reason, setReason] = React.useState("");

  const c = parseFloat(String(counted).replace(/,/g, "")) || 0;
  const diff = c - expected;
  const matched = c > 0 && Math.abs(diff) < 0.005;

  const stepMeta = [
    { n: 1, t: "المتوقع في الدرج" },
    { n: 2, t: "عدّ الفلوس" },
    { n: 3, t: "ملخص اليوم" },
  ];

  const numCell = (v, tone) => <MoneyAmount value={v} size="md" tone={tone} weight={700} />;

  return (
    <div style={{ height: "100%", boxSizing: "border-box", padding: 24, display: "flex", flexDirection: "column", gap: 18, alignItems: "center", overflowY: "auto" }}>
      {/* stepper */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 4 }}>
        {stepMeta.map((s, i) => (
          <React.Fragment key={s.n}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{
                width: 38, height: 38, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center",
                background: i < step ? "var(--money-in-solid)" : i === step ? "var(--brand)" : "var(--paper-200)",
                color: i <= step ? "#fff" : "var(--text-subtle)",
                fontFamily: "var(--font-number)", fontWeight: 800, fontSize: 17,
              }}>{i < step ? "✓" : s.n}</span>
              <span style={{ fontFamily: "var(--font-ui)", fontWeight: i === step ? 800 : 500, fontSize: "var(--text-md)", whiteSpace: "nowrap", color: i === step ? "var(--text-strong)" : "var(--text-subtle)" }}>{s.t}</span>
            </div>
            {i < 2 && <span style={{ width: 56, height: 2, background: i < step ? "var(--money-in-solid)" : "var(--paper-300)", borderRadius: 2 }} />}
          </React.Fragment>
        ))}
      </div>

      {/* STEP 1 — expected */}
      {step === 0 && (
        <Panel title="النظام حسبها لوحده" icon="calculator" style={{ width: 620 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[
              ["رصيد أول اليوم (مرحّل)", 7527, "neutral"],
              ["+ بيع كاش وتحصيل ديون", 423, "in"],
              ["− مشتريات ومصروفات وسحب", -4710, "out"],
            ].map(([label, v, tone], i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 4px", borderBottom: "1px solid var(--border-subtle)" }}>
                <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-body)" }}>{label}</span>
                {numCell(v, tone)}
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 4px 6px" }}>
              <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: 800, color: "var(--text-strong)" }}>المفروض في الدرج دلوقتي</span>
              <MoneyAmount value={expected} size="lg" weight={800} />
            </div>
          </div>
          <Button variant="primary" size="lg" fullWidth style={{ marginTop: 18 }} icon={<Icon name="banknote" size={22} />} onClick={() => setStep(1)}>
            عدّيت الفلوس — أكتب المعدود
          </Button>
        </Panel>
      )}

      {/* STEP 2 — count */}
      {step === 1 && (
        <Panel title="عدّ اللي في الدرج واكتبه" icon="banknote" style={{ width: 620 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between", height: 86, padding: "0 22px",
              background: "var(--surface-raised)", border: "1px solid var(--border-default)",
              borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-inset)",
            }}>
              <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", color: "var(--text-muted)" }}>المعدود</span>
              <input autoFocus inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="0.00"
                style={{ border: "none", outline: "none", background: "transparent", direction: "ltr", textAlign: "left", width: 260,
                  fontFamily: "var(--font-number)", fontVariantNumeric: "tabular-nums lining-nums", fontSize: 52, fontWeight: 800, color: "var(--text-strong)" }} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderRadius: "var(--radius-md)",
              background: c === 0 ? "var(--surface-sunken)" : matched ? "var(--money-in-wash)" : diff < 0 ? "var(--money-out-wash)" : "var(--warn-wash)" }}>
              <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-lg)", fontWeight: 700,
                color: c === 0 ? "var(--text-muted)" : matched ? "var(--money-in)" : diff < 0 ? "var(--money-out)" : "var(--warn)" }}>
                {c === 0 ? "الفرق" : matched ? "مطابق — تمام التمام" : diff < 0 ? "عجز" : "زيادة"}
              </span>
              <MoneyAmount value={Math.abs(diff)} size="lg" tone={c === 0 ? "muted" : matched ? "in" : diff < 0 ? "out" : "neutral"} />
            </div>

            {c > 0 && !matched && (
              <Input label="السبب (اختياري — من غير لوم)" placeholder="مثلًا: فكّة مش محسوبة…" value={reason} onChange={(e) => setReason(e.target.value)} />
            )}

            <div style={{ display: "flex", gap: 12 }}>
              <Button variant="secondary" size="lg" onClick={() => setStep(0)} style={{ flex: 1 }}>رجوع</Button>
              <Button variant="success" size="lg" fKey="F9" disabled={c <= 0} onClick={() => setStep(2)} style={{ flex: 2 }}>اعتماد التقفيلة</Button>
            </div>
          </div>
        </Panel>
      )}

      {/* STEP 3 — day summary */}
      {step === 2 && (
        <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            <Badge tone="success" solid>اتقفلت يومية النهارده</Badge>
            <BackupPill status="ok" time="اتعملت مع التقفيلة 10:58م" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <StatCard label="بعت بكام النهارده؟" value={4830} money tone="in" sub="38 فاتورة" />
            <StatCard label="ربح البضاعة" value={1140} money tone="in" sub="بعد تمن البضاعة" />
            <StatCard label="الصافي بعد المصاريف" value={610} money tone="in" sub="والسحب الشخصي 300 سطر لوحده" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <StatCard label="مصروفات اليوم" value={530} money tone="neutral" />
            <StatCard label="ديون جديدة (آجل)" value={365} money tone="neutral" sub="على دفتر العملاء" />
            <StatCard label={matched ? "الدرج مطابق" : diff < 0 ? "عجز اتسجل كتسوية" : "زيادة اتسجلت كتسوية"} value={Math.abs(diff)} money tone={matched ? "in" : "out"} sub={reason || "من غير لوم — النمط بيبان مع الوقت"} />
          </div>
          <Button variant="primary" size="lg" fullWidth icon={<Icon name="sunrise" size={22} />} onClick={() => { setStep(0); setCounted(""); setReason(""); }}>
            الرصيد اترحّل — ابدأ يوم جديد
          </Button>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { DayCloseScreen });
