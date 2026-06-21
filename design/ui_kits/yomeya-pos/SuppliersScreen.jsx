/* الموردون والمشتريات — "أنا عليّ كام لمين؟ ودخّلت إيه؟"
   Supplier balances with "ادفع له", plus the purchase-invoice log. */
function SuppliersScreen() {
  const { LedgerCard, StatCard, Button, MoneyAmount, Badge, Toast } = window.YomeyaDesignSystem_0000dd;

  const [suppliers, setSuppliers] = React.useState([
    { name: "مخزن النور للجملة", phone: "0100 700 1122", balance: 8750 },
    { name: "شركة الدلتا للمنظفات", phone: "0112 440 9087", balance: 2300 },
    { name: "معرض السلام للأواني", phone: "0101 220 5566", balance: 0 },
  ]);
  const [toast, setToast] = React.useState(null);
  const [addingSup, setAddingSup] = React.useState(false);
  const [addingInv, setAddingInv] = React.useState(false);

  const [purchases, setPurchases] = React.useState([
    { num: 144, sup: "مخزن النور للجملة", when: "النهارده 11:20ص", total: 5400, paid: 2000 },
    { num: 143, sup: "شركة الدلتا للمنظفات", when: "امبارح 6:40م", total: 2300, paid: 0 },
    { num: 142, sup: "مخزن النور للجملة", when: "3 يونيو", total: 7150, paid: 7150 },
    { num: 141, sup: "معرض السلام للأواني", when: "1 يونيو", total: 3900, paid: 3900 },
  ]);
  const totalOwed = suppliers.reduce((s, x) => s + x.balance, 0);

  const act = (title, message) => {
    setToast({ title, message });
    clearTimeout(pay._t); pay._t = setTimeout(() => setToast(null), 3000);
  };

  const pay = (name) => {
    setSuppliers((prev) => prev.map((s) => s.name === name ? { ...s, balance: 0 } : s));
    act("اتسجلت الدفعة", "الفلوس خرجت من الخزنة، ودفتر المورد اتصفّى.");
  };

  const payBadge = (p) => {
    if (p.paid >= p.total) return <Badge tone="success">مدفوعة</Badge>;
    if (p.paid > 0) return <Badge tone="warn">جزئي — باقي {(p.total - p.paid).toLocaleString("en-US")}</Badge>;
    return <Badge tone="danger">على الحساب</Badge>;
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* suppliers */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
        <StatCard label="انت عليك للموردين" value={totalOwed} money tone="neutral" sub="اللي تدفعه بيتخصم من الخزنة" />
        <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, paddingInlineEnd: 4 }}>
          {suppliers.map((s) => (
            <LedgerCard key={s.name} name={s.name} balance={s.balance} type="supplier" phone={s.phone} onAction={() => pay(s.name)} />
          ))}
        </div>
        <Button variant="secondary" icon={<Icon name="truck" size={20} />} onClick={() => setAddingSup(true)}>مورد جديد</Button>
      </div>

      {/* purchase invoices */}
      <Panel title="فواتير الشراء" icon="package-plus"
        action={<Button variant="primary" size="sm" icon={<Icon name="plus" size={18} />} onClick={() => setAddingInv(true)}>فاتورة شراء جديدة</Button>}>
        <Tbl
          cols={[
            { label: "#", width: "56px", align: "center" },
            { label: "المورد", width: "1fr" },
            { label: "التاريخ", width: "140px" },
            { label: "الإجمالي", width: "120px", align: "center" },
            { label: "الدفع", width: "180px" },
          ]}
          rows={purchases.map((p) => [
            <Num color="var(--text-subtle)" weight={500}>{p.num}</Num>,
            <span title={p.sup} style={{ fontWeight: 600, color: "var(--text-strong)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.sup}</span>,
            <span style={{ color: "var(--text-subtle)", fontSize: "var(--text-sm)", whiteSpace: "nowrap" }}>{p.when}</span>,
            <MoneyAmount value={p.total} size="sm" weight={700} />,
            payBadge(p),
          ])}
        />
        <p style={{ marginTop: 14, fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", color: "var(--text-subtle)" }}>
          كل فاتورة بتحدّث الكمية ومتوسط تكلفة الصنف تلقائيًا — وضع الإدخال السريع: صنف ← كمية ← سعر ← Enter.
        </p>
      </Panel>

      <NewPersonModal
        open={addingSup}
        kind="supplier"
        onClose={() => setAddingSup(false)}
        onSave={({ name, phone }) => {
          setSuppliers((prev) => [...prev, { name, phone, balance: 0 }]);
          setAddingSup(false);
          act("اتسجل المورد", `«${name}» بقى له دفتر — سجّل أول فاتورة شراء عليه.`);
        }}
      />

      <NewPurchaseModal
        open={addingInv}
        suppliers={suppliers}
        onClose={() => setAddingInv(false)}
        onSave={({ sup, total, paid }) => {
          const credit = total - paid;
          setPurchases((prev) => [{ num: Math.max(...prev.map((p) => p.num)) + 1, sup, when: "النهارده دلوقتي", total, paid }, ...prev]);
          if (credit > 0) setSuppliers((prev) => prev.map((s) => s.name === sup ? { ...s, balance: s.balance + credit } : s));
          setAddingInv(false);
          act("اتسجلت فاتورة الشراء", credit > 0 ? `المخزون اتحدث — واتسجل عليك ${credit.toLocaleString("en-US")} ج.م للمورد.` : "المخزون والتكلفة اتحدثوا — والفاتورة مدفوعة بالكامل.");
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

/* فاتورة شراء جديدة — مورد + إجمالي + المدفوع دلوقتي؛
   الباقي بيتسجل على الحساب تلقائيًا. */
function NewPurchaseModal({ open, suppliers = [], onClose, onSave }) {
  const { Input, Button, Badge, MoneyAmount } = window.YomeyaDesignSystem_0000dd;
  const [sup, setSup] = React.useState(suppliers[0] ? suppliers[0].name : "");
  const [total, setTotal] = React.useState("");
  const [paid, setPaid] = React.useState("");
  const n = (v) => parseFloat(String(v).replace(/,/g, "")) || 0;
  const t = n(total);
  const p = Math.min(n(paid), t);
  const credit = t - p;

  const save = () => {
    if (!t || !sup) return;
    onSave({ sup, total: t, paid: p });
    setTotal(""); setPaid("");
  };

  return (
    <Modal open={open} onClose={onClose} title="فاتورة شراء جديدة" icon="package-plus" width={560}
      footer={
        <React.Fragment>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>إلغاء</Button>
          <Button variant="primary" size="lg" disabled={!t || !sup} icon={<Icon name="check" size={20} />} onClick={save} style={{ flex: 2 }}>سجّل الفاتورة</Button>
        </React.Fragment>
      }>
      <ModalBody>
        <div>
          <FieldLabel>المورد</FieldLabel>
          <ChipGroup options={suppliers.map((s) => s.name)} value={sup} onChange={setSup} />
        </div>
        <FormGrid>
          <Input label="إجمالي الفاتورة" numeric suffix="ج.م" placeholder="0.00" value={total} onChange={(e) => setTotal(e.target.value)} autoFocus />
          <Input label="دفعت منها دلوقتي" numeric suffix="ج.م" placeholder="0.00" value={paid} onChange={(e) => setPaid(e.target.value)} />
        </FormGrid>
        {t > 0 && (
          credit > 0 ? (
            <Callout tone="out" right={<MoneyAmount value={credit} tone="out" size="md" />}>هيتسجل عليك للمورد</Callout>
          ) : (
            <Callout tone="in" icon="check">مدفوعة بالكامل — هتتخصم من الخزنة.</Callout>
          )
        )}
        <ModalNote>الأصناف والكميات بتتسجل جوّا الفاتورة — والمخزون ومتوسط التكلفة بيتحدثوا لوحدهم.</ModalNote>
      </ModalBody>
    </Modal>
  );
}

Object.assign(window, { SuppliersScreen, NewPurchaseModal });
