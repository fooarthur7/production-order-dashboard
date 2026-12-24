# Design

Design rules for the Production Order Dashboard web client. Every page follows this file. If the interface and this file disagree, raise it before changing either.

## Direction

- **Chosen: white ERP workspace.** A white sidebar, a light grey work area and white cards. One blue for actions and the current place. Data first: numbers are tabular, right-aligned in tables and left-aligned under their label in summary cards, and statuses carry text as well as colour. It suits a manager who scans many orders and changes a few.
- Default it replaces: the TailAdmin demo dashboard (charts, maps and marketing widgets). Not used, because this page is a work list, not an overview.
- Not chosen: **A, work order cards** (one large card per order). Readable, but about a third as many orders fit on screen. **C, dark control room** (huge counters on a dark side panel). Strong on a wall screen, but tiring at a desk and harder to keep accessible.
- Source: TailAdmin Vue (MIT). We take the layout shell, the colour scale, the type scale and a few base components, then trim them. No dark mode, no RTL and no template logos.

## Type

Font: Outfit Variable, self-hosted through `@fontsource-variable/outfit` (OFL-1.1). Fallback: `system-ui, sans-serif`. Numbers use `tabular-nums`.

| Token | Size / line height | Use |
|---|---|---|
| `--text-theme-xs` | 12px / 18px | Badges, helper text |
| `--text-theme-sm` | 14px / 20px | Table cells, labels, buttons, navigation |
| `--text-base` | 16px / 24px | Body text, form inputs (16px avoids zoom on phones) |
| `--text-title-sm` | 18px / 28px | Card and dialog titles |
| `--text-theme-xl` | 20px / 30px | Product name on phone cards, app name |
| `--text-heading-six` | 24px / 32px | Page title |
| `--text-metric` | 30px / 38px | Summary numbers (new step; TailAdmin has none between 24px and 36px) |

Weights: 400 body, 500 labels and buttons, 600 titles and numbers.

## Spacing

Tailwind's 4px spacing scale, limited to these steps: `1` 4px, `2` 8px, `3` 12px, `4` 16px, `5` 20px, `6` 24px, `8` 32px, `10` 40px, `12` 48px. Page padding: 16px on phones, 24px from 768px.

## Size, radius and elevation

| Token | Value | Use |
|---|---|---|
| `--radius-lg` | 8px | Buttons, inputs, navigation items |
| `--radius-xl` | 12px | Cards, dialogs |
| `--radius-full` | 9999px | Status badges |
| Control height | 40px (`h-10`); 44px (`h-11`) for the main action | Touch targets |
| `--shadow-theme-xs` | `0 1px 2px rgba(16,24,40,0.05)` | Buttons, inputs |
| `--shadow-theme-lg` | `0 12px 16px -4px rgba(16,24,40,0.08), 0 4px 6px -2px rgba(16,24,40,0.03)` | Dialogs and the notice |
| Sidebar width | 240px | From 1024px |
| Content max width | 1536px | Main area |
| `--container-dialog` | 480px | Dialog width, with at least 16px of margin on every side; taller content scrolls inside the dialog |
| `--spacing-notice` | 96px | Room kept free for the notice: scroll padding at the top from 768px (with 16px at the bottom, so a focused button is not cut off) and at the bottom on phones, plus space below the page content on phones while a notice is shown |

## Colour

All colours are CSS variables in `client/src/styles/main.css`. Contrast was checked against WCAG 2.2 AA.

| Variable | Value | Use | Contrast |
|---|---|---|---|
| `--color-gray-50` | #f9fafb | Work area | |
| `--color-white` | #ffffff | Sidebar, header, cards | |
| `--color-gray-100` | #f2f4f7 | Hover background of outline and ghost buttons and navigation items; disabled controls | |
| `--color-gray-200` | #e4e7ec | Card borders, row dividers, skeleton blocks (decorative) | |
| `--color-gray-500` | #667085 | Secondary text, table headers, form control borders | 4.97:1 on white |
| `--color-gray-700` | #344054 | Body text | 10.4:1 |
| `--color-gray-800` | #1d2939 | Titles, numbers | 14.7:1 |
| `--color-brand-50` | #ecf3ff | Current navigation item, In Progress background | |
| `--color-brand-500` | #465fff | Main buttons, focus ring, links | white text 4.84:1 |
| `--color-brand-600` | #3641f5 | Main button hover, current navigation text, In Progress text | 5.83:1 on brand-50 |
| `--color-warning-50` / `-800` | #fffaeb / #93370d | Pending | 7.21:1 |
| `--color-success-50` / `-700` | #ecfdf3 / #027a48 | Completed | 5.13:1 |
| `--color-error-50` / `-700` | #fef3f2 / #b42318 | Overdue, error messages, invalid field borders | 6.57:1 on white, 6.05:1 on error-50 |
| `--color-overlay` | rgba(16,24,40,0.5) | Behind the drawer and dialogs | |

Rules: status is always written in words; colour only supports it. Overdue adds the word "Overdue" next to the date. Form control borders use gray-500 because a 1.47:1 border (gray-300) is too faint to find the field. Text on brand-50 is always brand-600: brand-500 reaches only 4.34:1 there. Disabled controls use a gray-100 background with gray-500 text.

## Layout

- From 1024px: fixed 240px white sidebar (app name and "Production orders") on the left; white header on top: page context on the left, the signed-in username (from 768px) and an outline "Sign out" button on the right; grey work area.
- Below 1024px: the sidebar becomes a drawer opened from a header button. It traps focus, closes with Escape and returns focus to the button.
- Work area: page title and main action on one row (wraps on phones), then summary cards (4 across from 1024px, 2 across below), then the order card.
- Order card header: from 1280px (`xl`) the title with its helper line and the filter and sort controls share one row. Below that the title and helper line take the full row and the controls sit under them. Below 768px the filter buttons and "Sort by" wrap as one flow with 8px gaps, so "Sort by" shares the last button row when it fits.
- Sign-in page: no sidebar or header. One white card centred on the grey work area, at most `--container-dialog` wide with at least 16px of margin, a gray-200 border, radius-xl and 24px of padding. App name, page title "Sign in", messages, the two fields and a full-width 44px main button, 16px apart.
- A "Skip to content" link is the first focusable element. Landmarks: `nav` (labelled), `header`, `main`. After sign-in, focus moves to `main`, and after paging to the "Orders" heading, which is also scrolled into view. Neither shows an outline because they are not controls.
- Phones (375px) never scroll sideways.

## Components and states

| Component | From | Notes |
|---|---|---|
| Button | TailAdmin `ui/button` | Variants used: default, outline, ghost. Focus is a solid 3px brand-500 outline with a 2px offset (the template's 20% ring is too faint). Default and ghost have a transparent 1px border, which becomes visible in Windows high contrast mode |
| Badge | TailAdmin `ui/badge` | Fully round. Light variant only, without the coloured text shadow (it blurs small text) |
| Table | TailAdmin `ui/table` | Becomes stacked cards below 768px. Priority is right-aligned with `tabular-nums` and has no colour of its own, because red is kept for overdue; no score shows "–" and says "No priority" to screen readers |
| Dialog | TailAdmin `ui/dialog` on Reka UI | New order form and mobile navigation. Cancel and Escape discard what was typed in New order. When the order may already have been saved, the first close keeps the input, so the user can check the list and try again. The next close discards it |
| Sign-in card | New | Card, Input, Label, Field error and Button as above. A failed sign-in shows an error-50 block with error-700 text and radius-xl; an ended session shows one line of body text |
| Input, Label, Field error | TailAdmin `ui/input`, `ui/label` | Error text is linked with `aria-describedby`. Input turns off the native appearance, so on iPhone the date field is as wide as the other fields |
| Select | New | Native `select` that looks like Input: 40px high, gray-500 border, radius-lg. Used for "Sort by" with a visible label |
| Status filter | Outline Button in a labelled group | All, Pending, In Progress, Completed. The selected one has `aria-pressed="true"`, a brand-50 background, brand-600 text and a brand-500 border. In Windows high contrast mode, where these colours are replaced, its label is underlined |
| Notice | New | Result of the last action: success-50 with success-700 text, or error-50 with error-700 text, radius-xl, `--shadow-theme-lg`, and a Close button. At most `--container-dialog` wide. From 768px it is fixed 16px from the top, 192px from the right edge and at least 112px from the left, so it never covers Sign out, New order or the Menu button. On phones it is fixed 16px from the bottom and side edges. It never moves the rows under the pointer. A success message shows at most two lines. Stays until it is closed or the next action starts |

Every data view has four states: loading (skeleton rows, `aria-busy`), empty (one line and the main action), error (message from the API and a Retry button) and normal. Motion: colour and shadow transitions of 150ms only; none when `prefers-reduced-motion` is set.

## References

| Case | Observation | Decision | How this project uses it | Code |
|---|---|---|---|---|
| 04-06 SAP order browser | Main fields left, date and status right; quantities right-aligned; status uses colour and text; on phones the detail takes the full screen | Adopt alignment and double coding. Reject the master–detail split: an order has only five fields | Quantity right-aligned with `tabular-nums`; status pill with text; due date with an "Overdue" word | `client/src/components/orders/OrderTable.vue` |
| 04-24 Matomo analytics | White cards on light grey, thin borders, small labels above larger numbers; on phones cards re-order by priority | Adopt the card surface and label-over-number. Reject charts and uneven columns | Summary cards: label in `--text-theme-sm` gray-500, number in `--text-metric` gray-800; Overdue card comes first | `client/src/components/orders/SummaryCards.vue` |
| 04-22 Retool inventory (mobile) | Light list with two-line rows, fixed filter on top | Adopt two-line rows on phones. Reject bottom tabs: there is only one page | Below 768px each order is a card: order ID and priority on top, then product name and quantity, then status and due date, then the status buttons | `client/src/components/orders/OrderTable.vue` |
| TailAdmin Vue (MIT) | Sidebar and header shell, colour and type scales, base components | Adopt as the visual base, trimmed. Reject dark mode, RTL, charts, logos and demo pages | Tokens and components listed above | `client/src/styles/main.css`, `client/src/components/ui/`, `client/src/components/layout/` |
