Customer/supplier ledger card in shop language — "ليك عند فلان" (collect) or "عليك لفلان" (pay) — with balance, debt-aging badge and the matching action.

```jsx
<LedgerCard name="الحاج سامي" balance={450} type="customer" ageDays={34} phone="0100 123 4567" onAction={collect} />
<LedgerCard name="مخزن النور" balance={8750} type="supplier" onAction={pay} />
```

`balance <= 0` shows a "مسدد" badge and hides the action. Customer cards show the red overdue badge past 30 days.
