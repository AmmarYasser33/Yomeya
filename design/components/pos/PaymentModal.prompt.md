Cash payment modal — "استلمت كام؟". The owner types what was handed over; the modal computes the change ("الباقي") and offers quick-amount chips.

```jsx
<PaymentModal total={235.5} open={paying} onConfirm={({ change }) => finish(change)} onClose={() => setPaying(false)} />
```

Confirm is disabled until the received amount covers the total; shortfalls show "ناقص" in red, change shows in green. Single-purpose and keyboard-friendly (Enter confirms).
