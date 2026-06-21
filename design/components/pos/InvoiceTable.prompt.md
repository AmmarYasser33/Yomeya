Dense invoice line table for the sale screen; the current row is highlighted with an indigo wash + leading accent. Rows are striped, numbers tabular.

```jsx
<InvoiceTable activeIndex={1} rows={[
  { name: "شاي العروسة 250جم", qty: 2, price: 40 },
  { name: "رز الضحى 1ك", qty: 1, price: 135 },
  { name: "بيع متنوع", qty: 1, price: 25, note: "بيع سريع" },
]} />
```

Line totals are computed (qty × price). Pass `onRowClick` to make rows selectable.
