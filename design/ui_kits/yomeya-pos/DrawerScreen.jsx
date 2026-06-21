/* الخزنة — "الفلوس جت منين وراحت فين؟"
   The source of truth: every pound has a line and a reason.
   Running balance per line; deposit & owner's-draw are explicit actions. */
function DrawerScreen() {
  const { StatCard, Button, MoneyAmount, Toast } = window.YomeyaDesignSystem_0000dd;
  const [toast, setToast] = React.useState(null);
  const [cashModal, setCashModal] = React.useState(null); // "in" | "out" | null

  const [moves, setMoves] = React.useState([
    { when: "10:42م", what: "بيع كاش — فاتورة #311", icon: "shopping-cart", dir: "in", amt: 235 },
    { when: "9:58م", what: "بيع كاش — فاتورة #310", icon: "shopping-cart", dir: "in", amt: 88 },
    { when: "8:15م", what: "سحب شخصي — مصروف البيت", icon: "house", dir: "out", amt: 300 },
    { when: "6:40م", what: "دفعة لمورد — مخزن النور", icon: "truck", dir: "out", amt: 2000 },
    { when: "1:15م", what: "مصروف — كهربا (فاتورة مايو)", icon: "zap", dir: "out", amt: 410 },
    { when: "12:05م", what: "تحصيل من عميل — الحاج سامي", icon: "hand-coins", dir: "in", amt: 100 },
    { when: "11:20ص", what: "شراء بضاعة كاش — فاتورة #144", icon: "package-plus", dir: "out", amt: 2000 },
    { when: "10:00ص", what: "رصيد أول اليوم (مرحّل)", icon: "sunrise", dir: "in", amt: 7527 },
  ]);

  // running balance computed oldest→newest, displayed newest-first
  const oldestFirst = [...moves].reverse();
  let bal = 0;
  const withBal = oldestFirst.map((m) => { bal += m.dir === "in" ? m.amt : -m.amt; return { ...m, bal }; }).reverse();
  const inToday = moves.filter((m) => m.dir === "in" && !m.what.includes("مرحّل")).reduce((s, m) => s + m.amt, 0);
  const outToday = moves.filter((m) => m.dir === "out").reduce((s, m) => s + m.amt, 0);

  const act = (msg) => { setToast(msg); clearTimeout(act._t); act._t = setTimeout(() => setToast(null), 2800); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 24, height: "100%", boxSizing: "border-box" }}>
      {/* stats + actions */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 14, alignItems: "stretch" }}>
        <StatCard label="في الدرج دلوقتي" value={withBal[0].bal} money tone="in" />
        <StatCard label="دخل النهارده" value={inToday} money tone="in" />
        <StatCard label="خرج النهارده" value={outToday} money tone="neutral" />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
          <Button variant="secondary" icon={<Icon name="banknote-arrow-down" size={20} />} onClick={() => setCashModal("in")}>حطيت فلوس في الدرج</Button>
          <Button variant="secondary" icon={<Icon name="house" size={20} />} onClick={() => setCashModal("out")}>سحب شخصي</Button>
        </div>
      </div>

      {/* movements */}
      <Panel title="كشف حركة اليوم" icon="wallet" style={{ flex: 1 }} bodyStyle={{ padding: 0 }}>
        <Tbl
          cols={[
            { label: "الوقت", width: "110px" },
            { label: "الحركة — كل سطر له سبب", width: "1fr" },
            { label: "داخل", width: "150px", align: "center" },
            { label: "خارج", width: "150px", align: "center" },
            { label: "الرصيد بعدها", width: "170px", align: "center" },
          ]}
          rows={withBal.map((m) => [
            <Num color="var(--text-subtle)" weight={500} size="var(--text-sm)">{m.when}</Num>,
            <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <Icon name={m.icon} size={18} color={m.dir === "in" ? "var(--money-in)" : "var(--money-out)"} />
              {m.what}
            </span>,
            m.dir === "in" ? <MoneyAmount value={m.amt} tone="in" size="sm" showSign /> : <span style={{ color: "var(--text-disabled)" }}>—</span>,
            m.dir === "out" ? <MoneyAmount value={-m.amt} tone="out" size="sm" showSign /> : <span style={{ color: "var(--text-disabled)" }}>—</span>,
            <MoneyAmount value={m.bal} size="sm" weight={700} />,
          ])}
        />
      </Panel>

      <CashMoveModal
        open={!!cashModal}
        kind={cashModal || "in"}
        onClose={() => setCashModal(null)}
        onSave={({ amt, note }) => {
          const isIn = cashModal === "in";
          setMoves((prev) => [{
            when: "دلوقتي",
            what: isIn ? (note ? `إيداع — ${note}` : "إيداع — حطيت فلوس في الدرج") : (note ? `سحب شخصي — ${note}` : "سحب شخصي"),
            icon: isIn ? "banknote-arrow-down" : "house",
            dir: isIn ? "in" : "out",
            amt,
          }, ...prev]);
          setCashModal(null);
          act({ title: "اتسجلت الحركة", message: isIn ? "الفلوس دخلت الدرج بسببها ووقتها." : "اتسجل لوحده عشان حسابات المحل تفضل صح — من غير لوم." });
        }}
      />

      {toast && (
        <div style={{ position: "fixed", insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="info" title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

/* إيداع / سحب شخصي — مبلغ + سبب اختياري؛ كل سطر له سبب. */
function CashMoveModal({ open, kind = "in", onClose, onSave }) {
  const { Input, Button, MoneyAmount } = window.YomeyaDesignSystem_0000dd;
  const [amt, setAmt] = React.useState("");
  const [note, setNote] = React.useState("");
  const n = parseFloat(String(amt).replace(/,/g, "")) || 0;
  const isIn = kind === "in";

  const save = () => {
    if (!n) return;
    onSave({ amt: n, note: note.trim() });
    setAmt(""); setNote("");
  };

  return (
    <Modal open={open} onClose={onClose} title={isIn ? "حطيت فلوس في الدرج" : "سحب شخصي"} icon={isIn ? "banknote-arrow-down" : "house"} width={480}
      footer={
        <React.Fragment>
          <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>إلغاء</Button>
          <Button variant={isIn ? "success" : "primary"} size="lg" disabled={!n} icon={<Icon name="check" size={20} />} onClick={save} style={{ flex: 2 }}>
            {isIn ? "سجّل الإيداع" : "سجّل السحب"}
          </Button>
        </React.Fragment>
      }>
      <ModalBody>
        <Input label="المبلغ" numeric suffix="ج.م" placeholder="0.00" value={amt} onChange={(e) => setAmt(e.target.value)} autoFocus />
        <Input label="السبب (اختياري)" placeholder={isIn ? "فكّة الصبح من البيت…" : "مصروف البيت…"} value={note} onChange={(e) => setNote(e.target.value)} />
        {n > 0 && (
          <Callout tone={isIn ? "in" : "out"} right={<MoneyAmount value={isIn ? n : -n} tone={isIn ? "in" : "out"} size="md" showSign />}>
            {isIn ? "هيدخل الدرج" : "هيخرج من الدرج"}
          </Callout>
        )}
        {!isIn && <ModalNote>السحب الشخصي سطر لوحده — مش مصروف على المحل، ومن غير لوم.</ModalNote>}
      </ModalBody>
    </Modal>
  );
}

Object.assign(window, { DrawerScreen, CashMoveModal });
