Size × color variant grid with per-cell stock counts — for "model" items like an abaya. Zero stock is dimmed ("خلص"), low stock turns amber.

```jsx
<VariantPicker
  sizes={["52", "54", "56"]}
  colors={[{ name: "أسود", swatch: "#222" }, { name: "كحلي", swatch: "#26324d" }]}
  stock={{ "54|أسود": 2, "56|كحلي": 7 }}
  onPick={(size, color) => add(size, color)}
/>
```

Only non-out cells are clickable. Use on the sale screen and inventory detail.
