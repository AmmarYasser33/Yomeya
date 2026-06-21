Money formatted the Yomeya way: tabular Latin figures, thousands separators, currency suffix after the number, forced LTR, with strict color tones.

```jsx
<MoneyAmount value={3240} tone="in" size="lg" showSign />   {/* + 3,240.00 ج.م green */}
<MoneyAmount value={235.5} size="xl" tone="onBrand" />       {/* hero total */}
```

`tone`: `in` (green money-in), `out` (red money-out), `neutral`, `muted`, `onBrand`. `size` xl = the 56px running total.
