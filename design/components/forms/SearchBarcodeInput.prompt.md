The single combined search + barcode field at the top of the sale screen — one field for both typing item names and scanning barcodes.

```jsx
<SearchBarcodeInput value={q} onChange={e => setQ(e.target.value)} onSubmit={addItem} />
```

Always full-width and prominent. The trailing barcode glyph signals it also accepts scans. Enter fires `onSubmit`.
