---
name: yomeya-design
description: Use this skill to generate well-branded interfaces and assets for Yomeya «يومية» — an Arabic-first, fully-offline desktop POS & simple-bookkeeping app for small Egyptian retail shops. Either for production or throwaway prototypes/mocks. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping. Full RTL, Egyptian-Arabic voice, strict money color semantics (green in / red out / amber warn).
user-invocable: true
---

Read the `readme.md` file within this skill first — it is the design guide (brand context, content/voice fundamentals, visual foundations, iconography, and a manifest of every file). Then explore the other files.

Key facts to internalize before designing:
- **Fully RTL, Arabic-only UI.** Egyptian colloquial voice, zero accounting jargon (say "ليك عند فلان", never "مدين"). Talk to the shop owner ("الحاج سامي"), warm and reassuring.
- **Strict color semantics, never decorative:** GREEN = money in / success, RED = money out / overdue debt / destructive, AMBER = non-blocking warning. Brand accent = ink indigo (`--brand`), distinct from all three.
- **Money is the hero** — tabular Latin figures, thousands separators, currency suffix after the number (`1,234.50 ج.م`), 56px running total.
- **Calm "paper ledger" feel** — warm off-white page, soft warm shadows, no gradients/glass/illustration. Base 16px floor. Large controls (audience is 40-60). Icons always paired with a label (never icon-only).

How to use:
- **Visual artifacts** (slides, mocks, throwaway prototypes): copy assets out (fonts in `assets/fonts/`, mark in `assets/logo/`) and produce static/standalone HTML files. Link `styles.css` for tokens, or inline the token values. For component-based mocks, inline the primitives from `/components` (see `ui_kits/yomeya-pos/lib.jsx` for the pattern) — the `_ds_bundle.js` is only injected inside this product's Design System tab.
- **Production code**: copy the assets and read the rules here to become an expert in designing with this brand; the React primitives in `/components` and the screen patterns in `/ui_kits/yomeya-pos` are the reference implementation.

If invoked without other guidance, ask the user what they want to build, ask a few focused questions (which screen/flow, fidelity, variations), then act as an expert designer who outputs HTML artifacts or production code as needed — always RTL, always in the Yomeya voice.
