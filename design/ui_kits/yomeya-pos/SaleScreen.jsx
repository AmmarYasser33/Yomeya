/* The Sale screen — heart of Yomeya. Interactive: add items from the
   quick grid or the search/barcode field, adjust the current row with
   +/-, take cash (F2) through the payment modal, or sell on credit (F3).
   Keyboard-first, exactly as the product plan describes. */
function SaleScreen() {
  const { SearchBarcodeInput, QuickGrid, InvoiceTable, TotalPanel, Button, PaymentModal, Toast, EmptyState } = window.YomeyaDesignSystem_0000dd;

  const [rows, setRows] = React.useState([
    { name: "شاي العروسة 250جم", qty: 2, price: 40 },
    { name: "رز الضحى 1ك", qty: 1, price: 135 },
  ]);
  const [active, setActive] = React.useState(0);
  const [query, setQuery] = React.useState("");
  const [discount, setDiscount] = React.useState(0);
  const [paying, setPaying] = React.useState(false);
  const [returning, setReturning] = React.useState(false);
  const [toast, setToast] = React.useState(null);

  const subtotal = rows.reduce((s, r) => s + r.qty * r.price, 0);
  const total = Math.max(0, subtotal - discount);

  const flash = (t) => { setToast(t); clearTimeout(flash._t); flash._t = setTimeout(() => setToast(null), 3200); };

  const addItem = (item) => {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.name === item.name);
      if (i >= 0) { const next = [...prev]; next[i] = { ...next[i], qty: next[i].qty + 1 }; setActive(i); return next; }
      setActive(prev.length);
      return [...prev, { name: item.name, qty: 1, price: item.price }];
    });
  };

  const quickSale = () => { addItem({ name: "بيع متنوع", price: 25, note: "بيع سريع" }); flash({ tone: "info", title: "بيع سريع", message: "سطر بسعر يدوي — عدّل السعر من السطر." }); };

  const onSearch = (val) => {
    const found = YOMEYA_CATALOG.find((c) => c.name.includes(val.trim()));
    if (found) { addItem(found); setQuery(""); }
    else if (val.trim()) quickSale();
  };

  const bump = (delta) => setRows((prev) => {
    if (!prev[active]) return prev;
    const next = [...prev];
    const q = next[active].qty + delta;
    if (q <= 0) { next.splice(active, 1); setActive(Math.max(0, active - 1)); return next; }
    next[active] = { ...next[active], qty: q };
    return next;
  });

  const confirmCash = ({ change }) => {
    setPaying(false);
    flash({ tone: "success", title: "اتسجلت الفاتورة", message: `كاش — الباقي ${change.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م. اتحفظت ونزلت من المخزون.` });
    setRows([]); setActive(0); setDiscount(0); setQuery("");
  };

  const sellCredit = () => {
    if (!rows.length) return;
    flash({ tone: "info", title: "بيع آجل", message: "اختار العميل وهيتسجل على دفتره — «ليك عنده»." });
    setRows([]); setActive(0); setDiscount(0);
  };

  React.useEffect(() => {
    const onKey = (e) => {
      if (paying || returning) return; // modal owns the keyboard
      if (e.key === "F2") { e.preventDefault(); if (rows.length) setPaying(true); }
      else if (e.key === "F3") { e.preventDefault(); sellCredit(); }
      else if (e.key === "F4") { e.preventDefault(); setDiscount((d) => (d ? 0 : 5)); }
      else if (e.key === "F5") { e.preventDefault(); quickSale(); }
      else if (e.key === "F8") { e.preventDefault(); setReturning(true); }
      else if (e.key === "Escape") { setRows([]); setActive(0); setDiscount(0); }
      else if (e.key === "+") bump(1);
      else if (e.key === "-") bump(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: 24, gap: 16, boxSizing: "border-box" }}>
      {/* search + quick sale */}
      <div style={{ display: "flex", gap: 12 }}>
        <SearchBarcodeInput value={query} onChange={(e) => setQuery(e.target.value)} onSubmit={onSearch} style={{ flex: 1 }} />
        <Button variant="secondary" size="md" fKey="F5" icon={<Icon name="zap" size={20} />} onClick={quickSale}>بيع سريع</Button>
      </div>

      {/* main grid */}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, flex: 1, minHeight: 0 }}>
        {/* quick grid rail */}
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>أكتر 12 صنف</span>
          <div style={{ overflowY: "auto", paddingInlineEnd: 4 }}>
            <QuickGrid items={YOMEYA_CATALOG} columns={2} onPick={addItem} />
          </div>
        </div>

        {/* invoice column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
            {rows.length ? (
              <InvoiceTable rows={rows} activeIndex={active} onRowClick={setActive} />
            ) : (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--surface-card)", border: "1px dashed var(--border-default)", borderRadius: "var(--radius-md)" }}>
                <EmptyState
                  icon={<Icon name="shopping-cart" size={34} color="var(--brand)" />}
                  title="ابدأ بيعة جديدة"
                  message="دوس على صنف من الشبكة، أو اكتب اسمه أو امسح الباركود فوق."
                />
              </div>
            )}
          </div>
          <TotalPanel total={total} itemCount={rows.reduce((s, r) => s + r.qty, 0)} discount={discount} />
        </div>
      </div>

      {/* F-key action bar */}
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button variant="success" size="lg" fKey="F2" icon={<Icon name="banknote" size={22} />} onClick={() => rows.length && setPaying(true)} style={{ flex: 2 }}>كاش</Button>
        <Button variant="primary" size="lg" fKey="F3" icon={<Icon name="notebook-pen" size={22} />} onClick={sellCredit} style={{ flex: 2 }}>آجل</Button>
        <Button variant="secondary" size="lg" fKey="F4" icon={<Icon name="percent" size={20} />} onClick={() => setDiscount((d) => (d ? 0 : 5))} style={{ flex: 1 }}>خصم</Button>
        <Button variant="secondary" size="lg" fKey="F8" icon={<Icon name="undo-2" size={20} />} onClick={() => setReturning(true)} style={{ flex: 1 }}>مرتجع</Button>
        <Button variant="ghost" size="lg" onClick={() => { setRows([]); setActive(0); setDiscount(0); }}>إلغاء (Esc)</Button>
      </div>

      <PaymentModal total={total} open={paying} onConfirm={confirmCash} onClose={() => setPaying(false)} />

      <ReturnModal open={returning} onClose={() => setReturning(false)} onDone={(it, qty, refund) => {
        setReturning(false);
        flash({ tone: "info", title: "اتسجل المرتجع", message: `رجّعنا ${refund.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م من الدرج — والبضاعة رجعت المخزون.` });
      }} />

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone={toast.tone} title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

/* مرتجع — اختار الصنف من آخر الفواتير، حدد الكمية، والفلوس ترجع من الدرج. */
function ReturnModal({ open, onClose, onDone }) {
  const { Button, MoneyAmount } = window.YomeyaDesignSystem_0000dd;
  const recent = [
    { inv: 311, name: "شاي العروسة 250جم", price: 40 },
    { inv: 311, name: "رز الضحى 1ك", price: 135 },
    { inv: 310, name: "زيت عافية 1ل", price: 72 },
    { inv: 309, name: "صابون رابسو", price: 26 },
  ];
  const [sel, setSel] = React.useState(0);
  const [qty, setQty] = React.useState(1);
  const it = recent[sel];
  const refund = qty * it.price;
  return (
    <Modal open={open} onClose={onClose} title="مرتجع — رجّع صنف" icon="undo-2" width={520}
      footer={
        <React.Fragment>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>رجوع</Button>
          <Button variant="primary" size="lg" icon={<Icon name="undo-2" size={20} />} onClick={() => onDone(it, qty, refund)} style={{ flex: 2 }}>تسجيل المرتجع</Button>
        </React.Fragment>
      }>
      <ModalBody>
        <div>
          <FieldLabel>من آخر الفواتير</FieldLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {recent.map((r, i) => (
              <button key={i} onClick={() => setSel(i)} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 14px",
                borderRadius: "var(--radius-md)", cursor: "pointer", textAlign: "start",
                border: `1.5px solid ${i === sel ? "var(--brand)" : "var(--border-default)"}`,
                background: i === sel ? "var(--brand-tint)" : "var(--surface-card)",
                transition: "background var(--duration-fast), border-color var(--duration-fast)",
              }}>
                <span style={{ fontFamily: "var(--font-ui)", fontWeight: i === sel ? 700 : 500, color: i === sel ? "var(--brand)" : "var(--text-strong)" }}>{r.name}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--text-subtle)" }}>فاتورة #{r.inv}</span>
                  <MoneyAmount value={r.price} size="sm" weight={600} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel>الكمية المرتجعة</FieldLabel>
          <ChipGroup options={[1, 2, 3, 4]} value={qty} onChange={setQty} />
        </div>
        <Callout tone="out" right={<MoneyAmount value={refund} tone="out" size="md" />}>يرجع للزبون من الدرج</Callout>
        <ModalNote>البضاعة بترجع المخزون لوحدها — والمرتجع بيبان في كشف الخزنة وتقفيلة اليوم.</ModalNote>
      </ModalBody>
    </Modal>
  );
}

Object.assign(window, { SaleScreen });
