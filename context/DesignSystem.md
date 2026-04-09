# Kainos Design System

## Brand Identity

DEF uses Kainos brand colours and typography to create a professional, enterprise-grade interface that reflects Kainos's identity as a trusted delivery partner.

### Primary Brand Colours

| Token | Hex | Usage |
|-------|-----|-------|
| `kainos-navy` | `#1A1A2E` | Primary background, header, headings, data-dense UI |
| `kainos-red` | `#E63946` | Primary call-to-action, active nav, badges, brand accent |
| `kainos-coral` | `#FF6B6B` | Secondary accent, hover states, alerts |
| `kainos-light-grey` | `#F5F5F5` | Page background |
| `kainos-mid-grey` | `#9E9E9E` | Secondary text, placeholders |
| `kainos-dark` | `#212121` | Body text |
| `kainos-white` | `#FFFFFF` | Card backgrounds, inverted text |

### RAG Status Colours (Tailwind standard palette)

| Status | Background | Text | Border |
|--------|-----------|------|--------|
| Red | `red-100` | `red-800` | `red-300` |
| Amber | `amber-100` | `amber-800` | `amber-300` |
| Green | `green-100` | `green-800` | `green-300` |

### Score Badge Colours (score 1–5)

| Score | Colour |
|-------|--------|
| 1 | `red-600` |
| 2 | `red-400` |
| 3 | `amber-500` |
| 4 | `green-500` |
| 5 | `green-700` |

---

## Typography

**Font:** [Inter](https://fonts.google.com/specimen/Inter) — loaded via Google Fonts

Inter is chosen for its exceptional legibility at small sizes (10–14px), its professional appearance in data-dense dashboards, and its broad Unicode coverage for government content.

### Font Scale (DEF tokens)

| Token | Size | Line Height | Usage |
|-------|------|-------------|-------|
| `def-xs` | 0.75rem (12px) | 1.4 | Metadata, labels, table cells |
| `def-sm` | 0.875rem (14px) | 1.4 | Body copy, card content, form fields |
| `def-base` | 1rem (16px) | 1.5 | Default body |
| `def-lg` | 1.125rem (18px) | 1.4 | Section headings |
| `def-xl` | 1.25rem (20px) | 1.4 | Page sub-headings |
| `def-2xl` | 1.5rem (24px) | 1.3 | Page headings |
| `def-3xl` | 2rem (32px) | 1.25 | Hero/dashboard metrics |

---

## Component Patterns

### Buttons

```html
<!-- Primary (Kainos Red) -->
<button class="def-button">Action</button>

<!-- Secondary (Navy) -->
<button class="def-button def-button--secondary">Action</button>

<!-- Ghost (outline) -->
<button class="def-button def-button--ghost">Action</button>
```

### Cards

```html
<div class="def-card">
  <!-- Content with bg-white, rounded-lg, shadow-sm, border -->
</div>
```

Cards for pillar status use a coloured top border:
- Green pillar: `border-t-4 border-green-500`
- Amber pillar: `border-t-4 border-amber-500`
- Red pillar: `border-t-4 border-red-500`

### Tables

```html
<table class="def-table">
  <thead><tr><th>Column</th></tr></thead>
  <tbody><tr><td>Value</td></tr></tbody>
</table>
```

Navy header (`bg-[#1A1A2E] text-white`), alternating hover on rows.

### Form Controls

```html
<label class="def-label">Field Name</label>
<input class="def-input" type="text" />
<select class="def-select">...</select>
```

Focus state: `border-[#E63946] ring-1 ring-[#E63946]`

---

## Layout

### Page Shell

```
┌─────────────────────────────────────────┐
│ KainosHeader (navy, h-14)               │
│  K | Kainos | DEF   [Nav links]  [User] │
├─────────────────────────────────────────┤
│ <main> (max-w-screen-xl, px-4/6, py-6)  │
│  Page content                           │
├─────────────────────────────────────────┤
│ <footer> (navy, py-4)                   │
│  © Kainos Group plc    DEF v0.1         │
└─────────────────────────────────────────┘
```

### Spacing

Uses Tailwind's default spacing scale. Key values:
- Page padding: `px-4 sm:px-6`
- Card padding: `p-4`
- Section gap: `gap-4` (cards), `gap-6` (sections), `gap-8` (major sections)
- Stack gap: `space-y-3` (list items), `space-y-6` (section stacks)

### Responsive breakpoints

| Breakpoint | Width | Usage |
|-----------|-------|-------|
| `sm` | 640px | Mobile nav collapse, 2-col grids |
| `md` | 768px | Login 2-col, metric cards |
| `lg` | 1024px | Nav inline, AI panel sidebar |
| `xl` | 1280px | Max content width (`max-w-screen-xl`) |

---

## Accessibility

- Minimum contrast: 4.5:1 for text (WCAG 2.1 AA)
- Focus style: `outline: 3px solid #E63946; outline-offset: 2px`
- `aria-hidden="true"` on decorative icons/emojis
- `aria-pressed` on pillar card toggle buttons
- Semantic HTML: `<header>`, `<main id="main-content">`, `<nav>`, `<footer>`
- Labels associated with form controls via `def-label` + `def-input` pattern

---

## Design Principles

1. **Data density over decoration** — dashboards pack information efficiently; no unnecessary whitespace or empty hero sections.
2. **Actionable, not informational** — every screen should lead to a next action (RAIDD item, audit, escalation).
3. **Kainos brand, not generic SaaS** — navy and red assert Kainos identity; this is an internal tool that reflects Kainos professionalism.
4. **Progressive disclosure** — overview → detail → sub-detail. Don't show everything at once.
5. **RAG is a language** — Red/Amber/Green is instantly understood; use it consistently and don't introduce custom status colours.
