Top-12 quick-grid of best-selling item tiles for the sale screen's side rail; large tap targets with name + price.

```jsx
<QuickGrid columns={2} onPick={addItem} items={[
  { name: "شاي العروسة 250جم", price: 40 },
  { name: "رز الضحى 1ك", price: 135 },
]} />
```

Caller supplies the already-sorted top items. Tiles are ≥64px tall.
