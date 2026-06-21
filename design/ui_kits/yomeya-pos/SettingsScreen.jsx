/* الإعدادات — "بياناتي في أمان؟ وأظبط إيه؟"
   Backup first (the most important feature in the product), then shop
   data, printer, and the optional PIN lock. */
function SettingsScreen() {
  const { Input, Button, Badge, Toast } = window.YomeyaDesignSystem_0000dd;
  const [pin, setPin] = React.useState(true);
  const [wizard, setWizard] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const act = (t, m, tone = "success") => { setToast({ t, m, tone }); clearTimeout(act._t); act._t = setTimeout(() => setToast(null), 3000); };

  const backups = [
    { where: "على نفس الجهاز", detail: "مع كل تقفيلة + كل ساعة", icon: "hard-drive", last: "النهارده 10:42م", ok: true },
    { where: "فلاشة USB", detail: "سيب فلاشة مخصوصة في الجهاز", icon: "usb", last: "النهارده 10:42م", ok: true },
    { where: "Google Drive", detail: "أول ما النت يرجع بيلحق لوحده", icon: "cloud", last: "النهارده 9:00م", ok: true },
  ];

  const row = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "13px 4px", borderBottom: "1px solid var(--border-subtle)" };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16, padding: 24, height: "100%", boxSizing: "border-box", alignContent: "start", overflowY: "auto" }}>
      {/* Backup — the hero card */}
      <Panel title="النسخ الاحتياطي — 3 نسخ، اتنين بره الجهاز" icon="shield-check"
        action={<Badge tone="success">كله تمام</Badge>}>
        {backups.map((b, i) => (
          <div key={i} style={{ ...row, borderBottom: "1px solid var(--border-subtle)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Icon name={b.icon} size={20} color="var(--text-muted)" />
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontFamily: "var(--font-ui)", fontWeight: 700, color: "var(--text-strong)" }}>{b.where}</span>
                <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--text-subtle)" }}>{b.detail}</span>
              </span>
            </span>
            <Badge tone="success">✅ {b.last}</Badge>
          </div>
        ))}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <Button variant="primary" icon={<Icon name="archive-restore" size={19} />} onClick={() => act("معاينة قبل الاسترجاع", "«النسخة دي آخرها النهارده 10:42م وفيها 311 فاتورة» — تنفّذ؟", "info")} style={{ flex: 1 }}>
            استرجاع بضغطة واحدة
          </Button>
          <Button variant="secondary" icon={<Icon name="flask-conical" size={19} />} onClick={() => act("بروفة الاسترجاع", "آخر نسخة اتفتحت وسليمة — الباك أب اللي ما اتجربش مش باك أب.")} style={{ flex: 1 }}>
            بروفة استرجاع
          </Button>
        </div>
      </Panel>

      {/* Shop data */}
      <Panel title="بيانات المحل" icon="store"
        action={<Button variant="ghost" size="sm" icon={<Icon name="wand-sparkles" size={17} />} onClick={() => setWizard(true)}>معالج أول مرة</Button>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
          <Input label="اسم المحل (بيتطبع على الإيصال)" defaultValue="محل الحاج سامي للأدوات المنزلية" />
          <Input label="العنوان (اختياري)" defaultValue="شارع الملك فيصل — الجيزة" />
          <Input label="التليفون (اختياري)" numeric defaultValue="0100 123 4567" />
        </div>
      </Panel>

      {/* Printer */}
      <Panel title="طابعة الإيصالات" icon="printer">
        <div style={{ ...row }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Icon name="printer-check" size={20} color="var(--money-in)" />
            <span style={{ fontFamily: "var(--font-ui)", fontWeight: 600, color: "var(--text-strong)" }}>XPrinter XP-58 — متوصلة</span>
          </span>
          <Badge tone="success">شغالة</Badge>
        </div>
        <p style={{ marginTop: 12, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>
          الطابعة والباركود اختياريان — النظام كامل من غيرهم.
        </p>
        <Button variant="secondary" size="sm" style={{ marginTop: 8 }} onClick={() => act("طباعة تجريبية", "اتبعت إيصال تجريبي للطابعة.")}>اطبع إيصال تجربة</Button>
      </Panel>

      {/* PIN */}
      <Panel title="الرقم السري" icon="lock">
        <div style={{ ...row, borderBottom: "none" }}>
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "var(--font-ui)", fontWeight: 700, color: "var(--text-strong)" }}>قفل الدفاتر والتقارير والإعدادات</span>
            <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--text-subtle)" }}>البيع مفتوح دايمًا — القفل على الحسابات بس</span>
          </span>
          <button onClick={() => { setPin(!pin); act(pin ? "اتفتح القفل" : "اتقفل", pin ? "الدفاتر مفتوحة من غير رقم سري." : "محدش هيشوف حساباتك من غير الرقم."); }} aria-label="تفعيل الرقم السري" style={{
            width: 58, height: 32, borderRadius: 999, border: "none", cursor: "pointer", position: "relative",
            background: pin ? "var(--money-in-solid)" : "var(--paper-300)", transition: "background var(--duration-base)",
          }}>
            <span style={{ position: "absolute", top: 4, insetInlineStart: pin ? 30 : 4, width: 24, height: 24, borderRadius: "50%", background: "#fff", boxShadow: "var(--shadow-sm)", transition: "inset-inline-start var(--duration-base)" }} />
          </button>
        </div>
      </Panel>

      <FirstRunWizard
        open={wizard}
        onClose={() => setWizard(false)}
        onFinish={() => { setWizard(false); act("جاهز للشغل", "اتظبطت كل حاجة — يومك الأول يبدأ من شاشة البيع."); }}
      />

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone={toast.tone} title={toast.t} message={toast.m} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { SettingsScreen });
