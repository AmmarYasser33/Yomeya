Non-blocking toast for gentle, reassuring messages — never modal, never alarming.

```jsx
<Toast tone="warn" title="بتبيع بأقل من تمنها" message="سعر البيع أقل من تكلفة الصنف — تمام لو ده قصدك." onClose={dismiss} />
```

Tones: success, warn (the brand's non-blocking nudge), danger, info. Keep copy warm and Egyptian. Pass `action` for an inline ghost button.
