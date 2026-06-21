Labelled action button — the workhorse control; never icon-only, optional F-key badge for keyboard-first actions.

```jsx
<Button variant="success" size="lg" fKey="F2" icon={<i data-lucide="banknote" />}>
  كاش
</Button>
```

Variants: `primary` (ink indigo — default, non-money actions), `secondary` (paper, bordered), `ghost` (text-only emphasis), `success` (green — money in / confirm payment), `danger` (red — destructive / cancel invoice). Sizes `sm|md|lg` (40/48/56px). Pass `fKey` to surface the keyboard shortcut (كاش F2، آجل F3، خصم F4…). Always pass a text label as children.
