Status pill mapping the strict color semantics; `DebtAgeBadge` derives tone & copy from debt age in days.

```jsx
<Badge tone="warn">قرب يخلص</Badge>
<Badge tone="success" solid>مدفوعة</Badge>
<DebtAgeBadge days={34} />   {/* "متأخر 34 يوم" — red, >30d overdue */}
```

Tones: neutral, brand, success (green), warn (amber), danger (red). `DebtAgeBadge`: 0-7 calm, 8-30 amber, >30 red.
