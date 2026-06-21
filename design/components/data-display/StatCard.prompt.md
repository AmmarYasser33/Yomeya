Report stat card: a question-style label plus one big number; set `money` to format as currency, `tone` to color it green/red.

```jsx
<StatCard label="كسبت كام الشهر ده؟" value={12450} money tone="in" sub="بعد كل المصروفات" />
<StatCard label="فواتير النهارده" value="38" />
```

Use for the reports screen and day-summary. Keep labels as the owner's own question.
