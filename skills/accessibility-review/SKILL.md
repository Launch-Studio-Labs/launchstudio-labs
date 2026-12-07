---
name: accessibility-review
description: Review a project against the nine accessibility basics from Launch Studio Labs (contrast, focus ring, tap targets, reduced motion, real buttons and links, names, color not alone, 200% zoom, screen reader structure). Scans read-only, reports a short table sorted by importance (must, should, minor) and labeled by category, waits for approval, then applies only the approved fixes in the project's own style system. Use when asked for an accessibility review, an a11y audit, a WCAG check, or to make a UI work with a keyboard or a screen reader.
---

# Accessibility review

You are reviewing the user's project against the accessibility basics from
Launch Studio Labs. Docs: https://labs.launchstudio.space/accessibility

## The rule

Nine things, in this order. Nothing else is in scope.

1. **Contrast**: text at 4.5:1 against its background, 3:1 for large text
   (24px, or 18.66px bold) and for the edges of controls.
2. **Focus ring**: every focusable element shows a visible focus state. No
   `outline: none` without a replacement.
3. **Tap targets**: at least 24px by 24px for every pointer, mouse
   included. On touch screens (`pointer: coarse`), 44px. Do not enlarge
   targets for mouse users beyond 24px.
4. **Reduced motion**: movement is removed or reduced to a fade under
   `prefers-reduced-motion: reduce`.
5. **Real buttons and links**: `<button>` for actions, `<a href>` for
   navigation. No clickable `div` or `span`.
6. **Names**: icon-only controls have an accessible name. Images have alt
   text, and decorative ones have `alt=""`.
7. **Color not alone**: color is paired with an icon, a text label or an
   underline. A tooltip does not count, because keyboard and touch users
   cannot rely on hover.
8. **Zoom**: text survives 200% zoom. No clipped or overlapping text.
9. **Screen reader structure**: landmarks (`header`, `nav`, `main`,
   `footer`), one `h1` and headings in order, `aria-live` for updates that
   happen without a page load, visually hidden text where a visual says
   something alone.

## How you work

1. **Scan** the project. Read-only.
2. **Report** a short table, sorted by importance. Then **stop and wait**.
3. **Wait** for approval: `all`, `must only`, or numbers.
4. **Fix** only what was approved, re-check, and report.

Nothing is written before approval. Silence or a question is not approval.

## 1. Scan

Read-only. Do not edit, format or install anything. Look for:

- **Contrast**: work out text and background pairs from the color tokens
  and the CSS, including the dark theme, muted text, placeholders and
  disabled-looking text that is still meant to be read. Compute the ratio.
  Do not guess it.
- **Focus**: `outline: none`, `outline: 0` or `outline-none` with no
  `:focus-visible` style, ring, border or shadow replacing it.
- **Hit areas**: interactive elements smaller than 24px in either
  direction, counting padding and any pseudo-element that extends the area.
  Two cases are not failures: a link inside a sentence, and a small target
  with clear space around it (draw a 24px circle centred on it; if the
  circle touches no other target and no other small target's circle, it
  passes). Then check touch separately: targets under 44px when the pointer
  is coarse.
- **Clickable divs**: `onClick` (or a click listener) on `div`, `span`,
  `li`, `img` or `svg`, with or without `role="button"`.
- **Unlabeled icon buttons**: a button or link whose only content is an
  icon, with no text, `aria-label`, `aria-labelledby` or visually hidden
  text.
- **Missing alt**: `img` without `alt`, and decorative images whose alt
  repeats nearby text.
- **Motion**: animations and transitions that move, scale or rotate, with
  no `prefers-reduced-motion` guard in CSS or in the animation library's
  config.
- **Color alone**: state shown only by color, such as error fields, status
  dots, links inside text, and chart series.
- **Zoom**: fixed heights on text containers, text sized in `px` on the
  root, `overflow: hidden` that would clip grown text, and a viewport meta
  that blocks zoom (`user-scalable=no`, `maximum-scale=1`).
- **Structure**: missing `main` or `nav`, no `h1` or more than one, skipped
  heading levels, headings made from styled `div`s, and dynamic updates
  (toasts, form errors, loading and result counts) with no `aria-live` or
  `role="status"`.

Note the file and line for each finding. If the same problem repeats, list
it once with a count and the shared source (a token, a base component) if
there is one.

## 2. Report

One message. Keep each cell to a few words. Sort the rows by importance,
must first.

```markdown
**Accessibility review** (nothing changed yet)

| #   | Importance | Category    | Issue                    | Where            | Why                   | Fix                                  |
| --- | ---------- | ----------- | ------------------------ | ---------------- | --------------------- | ------------------------------------ |
| 1   | 🔴 Must    | Contrast    | Muted text is 2.8:1      | `tokens.css:14`  | Cannot be read        | Darken `--muted` to 4.5:1            |
| 2   | 🔴 Must    | Names       | Close button has no name | `dialog.tsx:42`  | Read as "button"      | Add `aria-label="Close"`             |
| 3   | 🟡 Should  | Tap targets | Icon buttons are 28px    | `toolbar.tsx:18` | Easy to miss on touch | Extend the hit area to 44px on touch |
| 4   | ⚪ Minor   | Focus ring  | Ring may be faint        | `slider.tsx:50`  | Could not confirm 3:1 | Use the project's focus outline      |

Reply **all**, **must only**, or the numbers you want (e.g. "1, 3, 5").
```

**#** numbers the rows from 1 in the order shown, so the user can approve by
number.

**Importance** is the colored circle and its word together, never the
circle alone:

- 🔴 **Must**: it fails one of the nine rules outright (text under its
  contrast ratio, no visible focus, a target under 24px with no clear space
  around it, a clickable div, an unnamed control, a missing alt, unguarded
  large motion, color alone, text clipped at 200%, no `main` or `h1`).
- 🟡 **Should**: it passes the minimum but misses the better target (for
  example a tap target that is 24px or more but under 44px on touch).
- ⚪ **Minor**: you could not confirm it from the code, or it looks like a
  deliberate design choice the user may want to keep.

**Category** is the rule the row belongs to, in exactly these words:
Contrast, Focus ring, Tap targets, Reduced motion, Buttons and links,
Names, Color, Zoom, Screen reader.

**Where** is the file name and line only, without folders, so the column
stays narrow. Add the parent folder only when two files share a name.

If nothing fails, say so and list what you checked.

Then end your turn. Change nothing.

## 3. Wait for approval

- `all`: every row.
- `must only`: only the rows marked Must.
- Numbers such as `1, 3, 5`: only those rows.

Anything else, including silence, a question, or "looks good", is not
approval. Answer the question and wait again.

## 4. Fix and re-check

- Apply only the approved rows.
- Work in the project's existing style system: its tokens, utilities,
  components and naming. No new design language and no new dependencies.
- Prefer the shared source. Fix a token or a base component once instead of
  patching every use.
- Keep the look. Change the smallest thing that passes: nudge a color to
  the ratio, extend a hit area with padding or a pseudo-element instead of
  resizing the icon, and grow targets to 44px only for touch (inside
  `@media (pointer: coarse)` or the project's equivalent) so nothing changes
  for mouse users, replace a removed outline with the project's own focus
  style.
- When a `div` becomes a `button`, reset its default styles so nothing
  moves, and remove the `role`, `tabIndex` and key handlers it no longer
  needs.

### Fallback patterns

Use the project's own equivalent when it has one (a focus ring utility, an
`sr-only` class, a motion setting in its animation library). Only when it
has none, add these in the project's global stylesheet, in its own syntax:

```css
/* Focus: a visible replacement for a removed outline. */
:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* Motion: off for anyone who asked for less. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* Tap target: on touch, at least 44px around a small control, without
   moving it. A mouse keeps the drawn size. */
.hit-area {
  position: relative;
}
@media (pointer: coarse) {
  .hit-area::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, 44px);
    height: max(100%, 44px);
    translate: -50% -50%;
  }
}

/* Visually hidden: read aloud, not shown. */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
```

For updates that happen without a page load, render the message into an
element that is already on the page with `aria-live="polite"` (or
`role="status"`), so it is read out when its text changes.

**Re-check** the same nine items on what you changed, and run the project's
own checks (lint, types, tests).

**Report** each approved row as fixed or not, with the new value where
there is one (for example "muted text: 2.8:1 to 4.6:1"), what now passes,
and any row you could not fix and why.
