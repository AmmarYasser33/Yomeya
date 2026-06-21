/* الأصناف والمخزون — "عندي إيه، بكام، وفاضل كام؟"
   Items table: qty, buy/sell price, reorder level, stock badges.
   The abaya is a "model" row that expands to its size×color grid. */
function InventoryScreen() {
  const { Input, Button, Badge, VariantPicker, MoneyAmount, Toast } = window.YomeyaDesignSystem_0000dd;
  const [q, setQ] = React.useState("");
  const [openModel, setOpenModel] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [toast, setToast] = React.useState(null);

  const [items, setItems] = React.useState([
    { name: "شاي العروسة 250جم", qty: 46, buy: 33, sell: 40, min: 12 },
    { name: "رز الضحى 1ك", qty: 9, buy: 118, sell: 135, min: 10 },
    { name: "عباية كلاسيك", model: true, qty: 29, buy: 380, sell: 520, min: 6 },
    { name: "زيت عافية 1ل", qty: 0, buy: 64, sell: 72, min: 8 },
    { name: "سكر أبيض 1ك", qty: -2, buy: 34, sell: 38, min: 15 },
    { name: "لبن جهينة 1ل", qty: 31, buy: 38, sell: 44, min: 10 },
  ]);
  const visible = items.filter((it) => it.name.includes(q.trim()));
  const lows = items.filter((it) => it.qty <= it.min).length;

  const stockBadge = (it) => {
    if (it.qty < 0) return <Badge tone="warn">سالب — في فاتورة لسه ما دخلتش</Badge>;
    if (it.qty === 0) return <Badge tone="danger">خلص</Badge>;
    if (it.qty <= it.min) return <Badge tone="warn">قرب يخلص</Badge>;
    return <Badge tone="success">متوفر</Badge>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* toolbar */}
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Input icon={<Icon name="search" size={20} />} prominent placeholder="دوّر باسم الصنف…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1 }} />
        <Badge tone={lows ? "warn" : "success"} style={{ height: 34 }}>{lows ? `${lows} أصناف محتاجة طلب` : "مفيش نواقص"}</Badge>
        <Button variant="primary" icon={<Icon name="plus" size={20} />} onClick={() => setAdding(true)}>صنف جديد</Button>
      </div>

      {/* table */}
      <Panel style={{ flex: 1 }} bodyStyle={{ padding: 0 }}>
        <Tbl
          cols={[
            { label: "الصنف", width: "1.6fr" },
            { label: "الكمية", width: "110px", align: "center" },
            { label: "سعر الشراء", width: "130px", align: "center" },
            { label: "سعر البيع", width: "130px", align: "center" },
            { label: "حد الطلب", width: "110px", align: "center" },
            { label: "الحالة", width: "240px" },
          ]}
          rows={visible.map((it) => [
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, color: "var(--text-strong)" }}>
              {it.model && (
                <button onClick={() => setOpenModel((v) => !v)} style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--indigo-200)", background: "var(--brand-wash)", color: "var(--brand)", borderRadius: "var(--radius-sm)", padding: "4px 10px", cursor: "pointer", fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 700 }}>
                  <Icon name={openModel ? "chevron-up" : "chevron-down"} size={14} color="var(--brand)" />
                  موديل بتشكيلة
                </button>
              )}
              {it.name}
            </span>,
            <Num color={it.qty < 0 ? "var(--warn)" : it.qty === 0 ? "var(--money-out)" : "var(--text-strong)"}>{it.qty}</Num>,
            <MoneyAmount value={it.buy} size="sm" weight={500} tone="muted" />,
            <MoneyAmount value={it.sell} size="sm" weight={700} />,
            <Num color="var(--text-subtle)" weight={500}>{it.min}</Num>,
            stockBadge(it),
          ])}
        />

        {/* model expansion */}
        {openModel && !q && (
          <div style={{ margin: "14px 4px 4px", padding: "16px 18px", background: "var(--surface-raised)", border: "1px dashed var(--border-default)", borderRadius: "var(--radius-md)", display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-sm)", fontWeight: 700, color: "var(--text-muted)", marginBottom: 10 }}>
                عباية كلاسيك — التشكيلات (مقاس × لون)
              </div>
              <VariantPicker
                sizes={["52", "54", "56"]}
                colors={[{ name: "أسود", swatch: "#1f1f1f" }, { name: "كحلي", swatch: "#26324d" }, { name: "بني", swatch: "#5a3d28" }]}
                stock={{ "52|أسود": 6, "52|كحلي": 3, "52|بني": 4, "54|أسود": 0, "54|كحلي": 5, "54|بني": 2, "56|أسود": 8, "56|كحلي": 0, "56|بني": 1 }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 28 }}>
              <Badge tone="danger">مقاس 54 أسود خلص</Badge>
              <Badge tone="danger">مقاس 56 كحلي خلص</Badge>
              <Badge tone="warn">مقاس 56 بني — آخر قطعة</Badge>
              <span style={{ fontFamily: "var(--font-ui)", fontSize: "var(--text-xs)", color: "var(--text-subtle)", maxWidth: 240 }}>
                التنبيه على مستوى التوليفة — مش «العباية خلصت».
              </span>
            </div>
          </div>
        )}
      </Panel>

      <NewItemModal open={adding} onClose={() => setAdding(false)} onSave={(it) => {
        setItems((prev) => [it, ...prev]);
        setAdding(false);
        setToast(it);
        clearTimeout(InventoryScreen._t); InventoryScreen._t = setTimeout(() => setToast(null), 3000);
      }} />

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="success" title="اتسجل الصنف" message={`«${toast.name}» بقى جاهز للبيع والبحث.`} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

/* صنف جديد — الاسم وسعر البيع بس الإجباريين؛ الباقي بعدين.
   لو سعر البيع أقل من الشراء — تنبيه كهرماني من غير منع. */
function NewItemModal({ open, onClose, onSave }) {
  const { Input, Button } = window.YomeyaDesignSystem_0000dd;
  const [name, setName] = React.useState("");
  const [barcode, setBarcode] = React.useState("");
  const [buy, setBuy] = React.useState("");
  const [sell, setSell] = React.useState("");
  const [qty, setQty] = React.useState("");
  const [min, setMin] = React.useState("");
  const n = (v) => parseFloat(String(v).replace(/,/g, "")) || 0;
  const belowCost = n(sell) > 0 && n(buy) > 0 && n(sell) < n(buy);
  const valid = name.trim() && n(sell) > 0;

  const save = () => {
    if (!valid) return;
    onSave({ name: name.trim(), buy: n(buy), sell: n(sell), qty: n(qty), min: n(min) || 5 });
    setName(""); setBarcode(""); setBuy(""); setSell(""); setQty(""); setMin("");
  };

  return (
    <Modal open={open} onClose={onClose} title="صنف جديد" icon="package-plus" width={560}
      footer={
        <React.Fragment>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>إلغاء</Button>
          <Button variant="primary" size="lg" disabled={!valid} icon={<Icon name="check" size={20} />} onClick={save} style={{ flex: 2 }}>سجّل الصنف</Button>
        </React.Fragment>
      }>
      <ModalBody>
        <FormGrid>
          <FieldFull>
            <Input label="اسم الصنف" placeholder="شاي العروسة 250جم" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </FieldFull>
          <Input label="سعر الشراء" numeric suffix="ج.م" placeholder="0.00" value={buy} onChange={(e) => setBuy(e.target.value)} />
          <Input label="سعر البيع" numeric suffix="ج.م" placeholder="0.00" value={sell} onChange={(e) => setSell(e.target.value)} />
          <Input label="الكمية الحالية" numeric placeholder="0" value={qty} onChange={(e) => setQty(e.target.value)} />
          <Input label="حد الطلب" numeric placeholder="5" value={min} onChange={(e) => setMin(e.target.value)} />
          <FieldFull>
            <Input label="الباركود" numeric placeholder="امسحه بالماسح أو اكتبه" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
          </FieldFull>
        </FormGrid>
        {belowCost && (
          <Callout tone="warn" icon="triangle-alert">بتبيع بأقل من تمنها — تمام لو ده قصدك، مش هنوقفك.</Callout>
        )}
        <ModalNote>الاسم وسعر البيع بس اللي لازمين — أي حاجة تانية تتظبط وانت شغال.</ModalNote>
      </ModalBody>
    </Modal>
  );
}

Object.assign(window, { InventoryScreen });
