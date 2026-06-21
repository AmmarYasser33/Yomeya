/* التقارير — "المحل كسبان ولا خسران؟"
   Six ready-made reports, no report builder. Each answers one question. */
function ReportsScreen() {
  const { StatCard, MoneyAmount, Badge, DebtAgeBadge, Button, Toast } = window.YomeyaDesignSystem_0000dd;
  const [rep, setRep] = React.useState("pnl");
  const [toast, setToast] = React.useState(null);
  const flash = (t) => { setToast(t); clearTimeout(ReportsScreen._t); ReportsScreen._t = setTimeout(() => setToast(null), 2800); };

  const REPORTS = [
    { key: "day", label: "ملخص اليوم", icon: "sun", q: "النهارده طلع إيه؟" },
    { key: "pnl", label: "الأرباح والخسائر", icon: "scale", q: "كسبان ولا خسران؟" },
    { key: "top", label: "الأكثر مبيعًا والأكثر ربحًا", icon: "trophy", q: "أركّز على إيه؟" },
    { key: "low", label: "النواقص", icon: "package-x", q: "أطلب إيه من المورد؟" },
    { key: "debt", label: "الديون وأعمارها", icon: "notebook-tabs", q: "أحصّل من مين؟" },
    { key: "cash", label: "كشف الخزنة", icon: "wallet", q: "الفلوس راحت فين؟" },
  ];

  const pnlRow = (label, v, tone, opts = {}) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 4px",
      borderBottom: opts.last ? "none" : "1px solid var(--border-subtle)",
      background: opts.hero ? "var(--money-in-wash)" : "transparent", borderRadius: opts.hero ? "var(--radius-md)" : 0,
      paddingInline: opts.hero ? 14 : 4 }}>
      <span style={{ fontFamily: "var(--font-ui)", fontSize: opts.hero ? "var(--text-lg)" : "var(--text-md)", fontWeight: opts.hero ? 800 : 500, color: "var(--text-strong)" }}>{label}</span>
      <MoneyAmount value={v} size={opts.hero ? "lg" : "md"} tone={tone} weight={opts.hero ? 800 : 700} />
    </div>
  );

  const topSell = [["شاي العروسة 250جم", "214 قطعة"], ["مياه حياة 1.5ل", "180 قطعة"], ["شيبسي كبير", "166 قطعة"], ["لبن جهينة 1ل", "97 قطعة"]];
  const topProfit = [["عباية كلاسيك", 4200], ["جبنة بيضا 1ك", 1130], ["رز الضحى 1ك", 940], ["زيت عافية 1ل", 610]];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* report list */}
      <Panel title="6 تقارير جاهزة" icon="chart-no-axes-column" bodyStyle={{ padding: 10 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {REPORTS.map((r) => {
            const on = r.key === rep;
            return (
              <button key={r.key} onClick={() => setRep(r.key)} style={{
                display: "flex", alignItems: "flex-start", gap: 11, padding: "11px 13px", borderRadius: "var(--radius-md)",
                border: "none", cursor: "pointer", textAlign: "start",
                background: on ? "var(--brand-tint)" : "transparent",
              }}>
                <Icon name={r.icon} size={20} color={on ? "var(--brand)" : "var(--text-subtle)"} style={{ flex: "none", marginTop: 2 }} />
                <span style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", fontWeight: on ? 800 : 600, color: on ? "var(--brand)" : "var(--text-strong)", lineHeight: 1.35 }}>{r.label}</span>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--text-subtle)", lineHeight: 1.4 }}>{r.q}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* report body */}
      <div style={{ minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        {rep === "pnl" && (
          <Panel title="الأرباح والخسائر — شهر مايو" icon="scale">
            {pnlRow("بعت بكام؟", 96400, "in")}
            {pnlRow("− تمن البضاعة اللي اتباعت", -71900, "out")}
            {pnlRow("= ربح البضاعة", 24500, "neutral")}
            {pnlRow("− مصروفات المحل", -9300, "out")}
            {pnlRow("= الصافي — انت كسبان", 15200, "in", { hero: true })}
            {pnlRow("سحب شخصي (سطر لوحده، مش مصروف)", -6500, "out", { last: true })}
            <p style={{ marginTop: 12, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>
              المعادلة البسيطة نفسها اللي في دماغك — من غير ولا مصطلح محاسبي.
            </p>
          </Panel>
        )}

        {rep === "top" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Panel title="الأكثر مبيعًا" icon="trophy">
              {topSell.map(([n, c], i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 4px", borderBottom: i < 3 ? "1px solid var(--border-subtle)" : "none" }}>
                  <span style={{ fontWeight: 600, color: "var(--text-strong)", fontFamily: "var(--font-ui)" }}>{n}</span>
                  <Num color="var(--text-muted)" weight={600}>{c}</Num>
                </div>
              ))}
            </Panel>
            <Panel title="الأكثر ربحًا" icon="gem" action={<Badge tone="brand">مش نفس القائمة!</Badge>}>
              {topProfit.map(([n, v], i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 4px", borderBottom: i < 3 ? "1px solid var(--border-subtle)" : "none" }}>
                  <span style={{ fontWeight: 600, color: "var(--text-strong)", fontFamily: "var(--font-ui)" }}>{n}</span>
                  <MoneyAmount value={v} tone="in" size="sm" />
                </div>
              ))}
            </Panel>
          </div>
        )}

        {rep === "low" && (
          <Panel title="النواقص — قايمة المشتريات" icon="package-x"
            action={<Button variant="secondary" size="sm" icon={<Icon name="printer" size={17} />} onClick={() => flash({ title: "اتبعتت للطابعة", message: "ورقة نواقص جاهزة — خدها للمورد." })}>اطبعها وخدها للمورد</Button>}>
            <Tbl
              cols={[{ label: "الصنف", width: "1fr" }, { label: "فاضل", width: "110px", align: "center" }, { label: "حد الطلب", width: "110px", align: "center" }, { label: "الحالة", width: "190px" }]}
              rows={[
                ["سكر أبيض 1ك", <Num color="var(--warn)">-2</Num>, <Num weight={500} color="var(--text-subtle)">15</Num>, <Badge tone="warn">سالب — سجّل الفاتورة</Badge>],
                ["زيت عافية 1ل", <Num color="var(--money-out)">0</Num>, <Num weight={500} color="var(--text-subtle)">8</Num>, <Badge tone="danger">خلص</Badge>],
                ["عباية كلاسيك — 54 أسود", <Num color="var(--money-out)">0</Num>, <Num weight={500} color="var(--text-subtle)">2</Num>, <Badge tone="danger">خلص</Badge>],
                ["رز الضحى 1ك", <Num color="var(--warn)">9</Num>, <Num weight={500} color="var(--text-subtle)">10</Num>, <Badge tone="warn">قرب يخلص</Badge>],
              ]}
            />
          </Panel>
        )}

        {rep === "debt" && (
          <Panel title="الديون وأعمارها — بالأقدم" icon="notebook-tabs">
            <Tbl
              cols={[{ label: "العميل", width: "1fr" }, { label: "ليك عنده", width: "150px", align: "center" }, { label: "من امتى", width: "170px" }]}
              rows={[
                ["الحاج سامي", <MoneyAmount value={450} tone="out" size="sm" />, <DebtAgeBadge days={34} />],
                ["أم محمد", <MoneyAmount value={275} tone="out" size="sm" />, <DebtAgeBadge days={12} />],
                ["أسطى رمضان", <MoneyAmount value={90} tone="out" size="sm" />, <DebtAgeBadge days={4} />],
              ]}
            />
            <p style={{ marginTop: 12, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>أي دين عدّى 30 يوم بيتظلل أحمر — حصّله الأول.</p>
          </Panel>
        )}

        {rep === "day" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <StatCard label="بعت بكام النهارده؟" value={4830} money tone="in" sub="38 فاتورة" />
            <StatCard label="ربح البضاعة" value={1140} money tone="in" />
            <StatCard label="مصروفات اليوم" value={530} money tone="neutral" />
            <StatCard label="ديون جديدة (آجل)" value={365} money tone="neutral" />
          </div>
        )}

        {rep === "cash" && (
          <Panel title="كشف الخزنة — مختصر اليوم" icon="wallet">
            <Tbl
              cols={[{ label: "الحركة", width: "1fr" }, { label: "المبلغ", width: "170px", align: "center" }]}
              rows={[
                ["بيع كاش (31 فاتورة)", <MoneyAmount value={4465} tone="in" size="sm" showSign />],
                ["تحصيل ديون", <MoneyAmount value={100} tone="in" size="sm" showSign />],
                ["شراء بضاعة + دفعات موردين", <MoneyAmount value={-4000} tone="out" size="sm" showSign />],
                ["مصروفات", <MoneyAmount value={-530} tone="out" size="sm" showSign />],
                ["سحب شخصي", <MoneyAmount value={-300} tone="out" size="sm" showSign />],
              ]}
            />
            <p style={{ marginTop: 12, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>الكشف الكامل بسطر لكل حركة في شاشة «الخزنة».</p>
          </Panel>
        )}
      </div>

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="info" title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { ReportsScreen });
