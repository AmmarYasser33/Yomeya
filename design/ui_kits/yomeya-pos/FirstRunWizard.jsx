/* معالج أول مرة — 4 خطوات وتبدأ الشغل: المحل ← الخزنة ← الأصناف ← النسخ.
   كل خطوة سؤال واحد، ومفيش حاجة إجبارية غير اسم المحل. */
function FirstRunWizard({ open, onClose, onFinish }) {
  const { Input, Button, Badge, MoneyAmount } = window.YomeyaDesignSystem_0000dd;

  const [step, setStep] = React.useState(0);
  const [shop, setShop] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [opening, setOpening] = React.useState("");
  const [list, setList] = React.useState([]);
  const [iName, setIName] = React.useState("");
  const [iPrice, setIPrice] = React.useState("");
  const [usb, setUsb] = React.useState(true);
  const [drive, setDrive] = React.useState(false);

  const n = (v) => parseFloat(String(v).replace(/,/g, "")) || 0;
  const STEPS = ["المحل", "الخزنة", "الأصناف", "النسخ الاحتياطي"];

  const addItem = () => {
    if (!iName.trim() || !n(iPrice)) return;
    setList((prev) => [...prev, { name: iName.trim(), price: n(iPrice) }]);
    setIName(""); setIPrice("");
  };

  const lbl = { fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-muted)", lineHeight: 1.65 };
  const noteStyle = { fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)", lineHeight: 1.65 };

  const backupRow = (icon, title, sub, control) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "13px 4px", borderBottom: "1px solid var(--border-subtle)" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Icon name={icon} size={20} color="var(--text-muted)" />
        <span style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontFamily: "var(--font-ui)", fontWeight: 700, color: "var(--text-strong)" }}>{title}</span>
          <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--text-subtle)" }}>{sub}</span>
        </span>
      </span>
      {control}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="أهلًا بيك في يومية — 4 خطوات وتبدأ" icon="wand-sparkles" width={660}
      footer={
        <React.Fragment>
          {step > 0 && <Button variant="secondary" size="lg" onClick={() => setStep(step - 1)} style={{ flex: 1 }}>رجوع</Button>}
          {step < 3 && <Button variant="primary" size="lg" disabled={step === 0 && !shop.trim()} onClick={() => setStep(step + 1)} style={{ flex: 2 }}>التالي</Button>}
          {step === 3 && <Button variant="success" size="lg" icon={<Icon name="check" size={20} />} onClick={() => onFinish && onFinish()} style={{ flex: 2 }}>ابدأ الشغل</Button>}
        </React.Fragment>
      }>
      {/* stepper */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 30, height: 30, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none",
                background: i < step ? "var(--money-in-solid)" : i === step ? "var(--brand)" : "var(--paper-200)",
                color: i <= step ? "#fff" : "var(--text-subtle)", fontFamily: "var(--font-number)", fontWeight: 800, fontSize: 14 }}>{i < step ? "✓" : i + 1}</span>
              <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: i === step ? 800 : 500, color: i === step ? "var(--text-strong)" : "var(--text-subtle)", whiteSpace: "nowrap" }}>{s}</span>
            </div>
            {i < 3 && <span style={{ flex: 1, height: 2, background: i < step ? "var(--money-in-solid)" : "var(--paper-300)", borderRadius: 2 }} />}
          </React.Fragment>
        ))}
      </div>

      {step === 0 && (
        <ModalBody>
          <p style={lbl}>قول لنا عن محلك — الاسم ده اللي هيتطبع على الإيصال.</p>
          <Input label="اسم المحل" placeholder="محل الحاج سامي للأدوات المنزلية" value={shop} onChange={(e) => setShop(e.target.value)} autoFocus />
          <Input label="التليفون (اختياري)" numeric placeholder="0100 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </ModalBody>
      )}

      {step === 1 && (
        <ModalBody>
          <p style={lbl}>عدّ اللي في الدرج دلوقتي واكتبه — ده رصيد البداية.</p>
          <Input label="كام في الدرج دلوقتي؟" numeric suffix="ج.م" placeholder="0.00" value={opening} onChange={(e) => setOpening(e.target.value)} autoFocus />
          <ModalNote>مش لازم يكون مظبوط للقرش — تقدر تظبطه في أول تقفيلة، من غير لوم.</ModalNote>
        </ModalBody>
      )}

      {step === 2 && (
        <ModalBody>
          <p style={lbl}>سجّل كام صنف من أكتر اللي بيتباع عندك — وسيب الباقي لبعدين.</p>
          <FormGrid>
            <Input label="اسم الصنف" placeholder="شاي العروسة 250جم" value={iName} onChange={(e) => setIName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} />
            <Input label="سعر البيع" numeric suffix="ج.م" placeholder="0.00" value={iPrice} onChange={(e) => setIPrice(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} />
          </FormGrid>
          <Button variant="secondary" fullWidth onClick={addItem} disabled={!iName.trim() || !n(iPrice)} icon={<Icon name="plus" size={18} />}>زوّد الصنف</Button>
          {list.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {list.map((it, i) => (
                <Badge key={i} tone="brand">{it.name} — {it.price.toLocaleString("en-US")} ج.م</Badge>
              ))}
            </div>
          )}
          <ModalNote>مش شرط دلوقتي خالص — تقدر تبيع «بيع سريع» من غير أصناف، والنظام بيقترح عليك تسجيل اللي بيتكرر.</ModalNote>
        </ModalBody>
      )}

      {step === 3 && (
        <ModalBody gap={4}>
          <p style={{ ...lbl, marginBottom: 8 }}>بياناتك بتتحفظ في 3 نسخ — اتنين منهم بره الجهاز.</p>
          {backupRow("hard-drive", "على نفس الجهاز", "مع كل تقفيلة + كل ساعة", <Badge tone="success">شغال دايمًا</Badge>)}
          {backupRow("usb", "فلاشة USB", "سيب فلاشة مخصوصة في الجهاز", usb
            ? <Button variant="success" size="sm" icon={<Icon name="check" size={16} />} onClick={() => setUsb(false)}>مفعّلة</Button>
            : <Button variant="secondary" size="sm" onClick={() => setUsb(true)}>فعّلها</Button>)}
          {backupRow("cloud", "Google Drive", "أول ما النت يرجع بيلحق لوحده", drive
            ? <Button variant="success" size="sm" icon={<Icon name="check" size={16} />} onClick={() => setDrive(false)}>مفعّل</Button>
            : <Button variant="secondary" size="sm" onClick={() => setDrive(true)}>فعّله</Button>)}
          <ModalNote style={{ marginTop: 10 }}>نصيحة من القلب: خلي نسخة بره الجهاز — الباك أب اللي ما اتجربش مش باك أب.</ModalNote>
        </ModalBody>
      )}
    </Modal>
  );
}

Object.assign(window, { FirstRunWizard });
