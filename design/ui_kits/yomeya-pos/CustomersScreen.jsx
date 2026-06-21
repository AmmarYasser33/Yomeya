/* دفتر العملاء — "مين واخد مني كام ومن امتى؟"
   Balances sorted largest-first, a card per customer, and the selected
   customer's full statement. "سدّد" settles and writes a green line. */
function CustomersScreen() {
  const { LedgerCard, StatCard, Button, MoneyAmount, Badge, Toast } = window.YomeyaDesignSystem_0000dd;

  const [customers, setCustomers] = React.useState([
    { name: "الحاج سامي", phone: "0100 123 4567", balance: 450, age: 34, history: [
      { when: "6 مايو", what: "بيع آجل — أدوات مطبخ", dir: "out", amt: 320 },
      { when: "21 مايو", what: "بيع آجل — طقم شاي", dir: "out", amt: 230 },
      { when: "28 مايو", what: "سداد جزئي", dir: "in", amt: 100 },
    ]},
    { name: "أم محمد", phone: "0111 555 2390", balance: 275, age: 12, history: [
      { when: "25 مايو", what: "بيع آجل — مفرش سفرة", dir: "out", amt: 275 },
    ]},
    { name: "أسطى رمضان", phone: "0122 808 4411", balance: 90, age: 4, history: [
      { when: "5 يونيو", what: "بيع آجل — خرطوم 10م", dir: "out", amt: 90 },
    ]},
    { name: "مدام نجوى", phone: "0109 332 7180", balance: 0, age: 0, history: [
      { when: "12 مايو", what: "بيع آجل — صينية تيفال", dir: "out", amt: 210 },
      { when: "30 مايو", what: "سداد كامل", dir: "in", amt: 210 },
    ]},
  ]);
  const [sel, setSel] = React.useState(0);
  const [toast, setToast] = React.useState(null);
  const [adding, setAdding] = React.useState(false);

  const sorted = [...customers].sort((a, b) => b.balance - a.balance);
  const cur = sorted[sel] || sorted[0];
  const totalOwed = customers.reduce((s, c) => s + c.balance, 0);

  const settle = (name) => {
    setCustomers((prev) => prev.map((c) => c.name === name
      ? { ...c, balance: 0, age: 0, history: [...c.history, { when: "النهارده", what: "سداد كامل", dir: "in", amt: c.balance }] }
      : c));
    setToast({ title: "تم التحصيل", message: `اتسجل السداد، والفلوس دخلت الخزنة.` });
    clearTimeout(settle._t); settle._t = setTimeout(() => setToast(null), 3000);
  };

  let running = 0;
  const stmtRows = cur.history.map((h) => {
    running += h.dir === "out" ? h.amt : -h.amt;
    return [
      <span style={{ color: "var(--text-subtle)", fontSize: "var(--text-sm)" }}>{h.when}</span>,
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icon name={h.dir === "out" ? "notebook-pen" : "hand-coins"} size={18} color={h.dir === "out" ? "var(--money-out)" : "var(--money-in)"} />
        {h.what}
      </span>,
      <MoneyAmount value={h.amt} tone={h.dir === "out" ? "out" : "in"} size="sm" showSign={h.dir === "in"} />,
      <MoneyAmount value={running} size="sm" weight={700} tone={running > 0 ? "out" : "neutral"} />,
    ];
  });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* customer list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
        <StatCard label="ليك عند الناس كلهم" value={totalOwed} money tone={totalOwed ? "out" : "in"} sub="مرتّبين بالأكبر" />
        <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, paddingInlineEnd: 4 }}>
          {sorted.map((c, i) => (
            <div key={c.name} onClick={() => setSel(i)} style={{ cursor: "pointer", outline: i === sel ? "2px solid var(--brand)" : "none", outlineOffset: 2, borderRadius: "var(--radius-lg)" }}>
              <LedgerCard name={c.name} balance={c.balance} type="customer" ageDays={c.age} phone={c.phone} onAction={() => settle(c.name)} />
            </div>
          ))}
        </div>
        <Button variant="secondary" icon={<Icon name="user-plus" size={20} />} onClick={() => setAdding(true)}>عميل جديد</Button>
      </div>

      {/* statement */}
      <Panel title={`كشف حساب — ${cur.name}`} icon="notebook-tabs"
        action={cur.balance > 0 && cur.age > 30 ? <Badge tone="danger">دين قديم — حصّله الأول</Badge> : null}>
        <Tbl
          cols={[
            { label: "التاريخ", width: "110px" },
            { label: "الحركة", width: "1fr" },
            { label: "المبلغ", width: "150px", align: "center" },
            { label: "ليك عنده", width: "150px", align: "center" },
          ]}
          rows={stmtRows}
        />
        {stmtRows.length === 0 && (
          <p style={{ marginTop: 14, fontFamily: "var(--font-ui)", fontSize: "var(--text-md)", color: "var(--text-muted)", textAlign: "center", padding: "18px 0" }}>
            لسه مفيش حركات — أول بيع آجل هيتسجل هنا.
          </p>
        )}
        <p style={{ marginTop: 14, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>
          الفاتورة ما بتتعدلش — أي تصحيح بيتسجل كحركة جديدة، زي الدفتر بالظبط.
        </p>
      </Panel>

      <NewPersonModal
        open={adding}
        kind="customer"
        onClose={() => setAdding(false)}
        onSave={({ name, phone }) => {
          setCustomers((prev) => [...prev, { name, phone, balance: 0, age: 0, history: [] }]);
          setAdding(false);
          setToast({ title: "اتسجل في الدفتر", message: `«${name}» بقى له صفحة — أول بيع آجل هيتسجل عليها.` });
          clearTimeout(settle._t); settle._t = setTimeout(() => setToast(null), 3000);
        }}
      />

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="success" title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

/* عميل / مورد جديد — الاسم بس الإجباري؛ التليفون اختياري. */
function NewPersonModal({ open, kind = "customer", onClose, onSave }) {
  const { Input, Button } = window.YomeyaDesignSystem_0000dd;
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const isCustomer = kind === "customer";
  const save = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), phone: phone.trim() || null });
    setName(""); setPhone("");
  };
  return (
    <Modal open={open} onClose={onClose} title={isCustomer ? "عميل جديد" : "مورد جديد"} icon={isCustomer ? "user-plus" : "truck"} width={480}
      footer={
        <React.Fragment>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>إلغاء</Button>
          <Button variant="primary" size="lg" disabled={!name.trim()} icon={<Icon name="check" size={20} />} onClick={save} style={{ flex: 2 }}>
            {isCustomer ? "سجّل العميل" : "سجّل المورد"}
          </Button>
        </React.Fragment>
      }>
      <ModalBody>
        <Input label="الاسم" placeholder={isCustomer ? "الحاج سامي" : "مخزن النور للجملة"} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <Input label="التليفون (اختياري)" numeric placeholder="0100 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <ModalNote>
          {isCustomer ? "الرصيد بيبدأ صفر — وبيتحرك مع أول بيع آجل أو سداد." : "أول فاتورة شراء على الحساب هتفتح رصيده."}
        </ModalNote>
      </ModalBody>
    </Modal>
  );
}

Object.assign(window, { CustomersScreen, NewPersonModal });
