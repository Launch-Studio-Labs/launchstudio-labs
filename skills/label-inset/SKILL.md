---
name: label-inset
description: Add the optical label inset (a label above a rounded container is nudged in by about 0.293 of the corner radius, the 45° point of the corner) to a project, written in whatever way the project already styles things. Looks at the project first, proposes a short plan and waits for the user's OK, then adds one reusable utility. Use when asked for optical alignment of labels, titles or section headers above rounded cards, fields or groups, or when a label "sticks out" past a rounded corner.
---

# Optical label inset

You are adding the **optical label inset** from Launch Studio Labs to the
user's project: one reusable utility that nudges a label sitting above a
rounded container in from the container's left edge, so the two look
aligned. Docs and live demo: https://labs.launchstudio.space/label-inset

## The rule

```
inset = r − r × cos 45° = r × (1 − 1/√2) ≈ r × 0.2929
```

- `r` is the container's corner radius on the side the label starts from.
- A rounded corner only reaches the container's flat edge at the end of its
  arc. The eye reads the edge from about halfway round, the 45° point,
  which sits `0.2929 × r` in. A label set flush with the flat edge looks
  like it hangs out past the corner.
- `r / 3` is the shortcut for mental maths and for design tools. It lands
  at 48° on the arc instead of 45°, which is 1px more at a 24px radius.
  Use the exact factor in code.
- A pill's radius is half its height, not `9999px`: a 44px tall pill field
  has `r = 22px`, so its label moves in 6.4px.

As a single CSS declaration, with the label's wrapper supplying `--radius`:

```css
padding-inline-start: calc(var(--radius) * 0.2929);
```

That declaration is the reference. Express it in whatever form the project
uses; the maths must stay the same. `padding-inline-start` follows the
reading direction, so right-to-left layouts inset from the right.

## When not to use it

- The inset comes out under 2px (a radius under about 7px): leave the
  label flush. The nudge can't be seen and only adds a magic number.
- The label is inside the container: it follows the container's padding.
- The label is centred, or sits beside the container instead of above it.
- The label is far from the container (more than about one line of text):
  the two no longer read as a pair.
- The label's left edge is part of a shared column, such as a form where
  every label and help text lines up: move the whole column or none of it.

## How you work

1. **Read** the project: how to add the utility, and where it would apply.
2. **Ask for the OK**: how you'll add it, and a table of places to use it.
   Then **stop and wait**.
3. **Do** what the user confirmed, and nothing else.

Nothing is written before the OK. Silence or a question is not approval.

## 1. Read the project

Start from what the user told you. Then work out, from the project itself:

- **How to add it**: how styles are written here (the convention the
  existing components actually follow), where shared styling lives, and any
  radius tokens to reuse.
- **Where it would be useful**: labels, titles and section headers that sit
  directly above a rounded container and start at its left edge: field
  labels above inputs, section headers above cards and grouped lists,
  titles above panels. For each, note the container's radius, the label's
  current inset and what the rule gives. Skip the cases under "When not to
  use it", and labels that are already inset by about the right amount.

If you can't tell how the project styles things, ask instead of guessing.

## 2. Ask for the OK

One message, two parts:

```markdown
**Optical label inset** (nothing changed yet)

**How I'll add it:** one or two sentences: the utility's name, the file it
goes in, and how a label uses it.

**Where to use it:** confirm the rows you want.

| # | Where | Radius | Now | With the rule |
| - | ----- | ------ | --- | ------------- |
| 1 | `billing-section.tsx`: "Payment method" above the card | 24px | 0px | 7px |
| 2 | `search-field.tsx`: label above the pill field | 22px | 0px | 6.4px |

Reply **OK** for all, the numbers you want (e.g. "1, 3"), or "just the
utility".
```

Then end your turn.

## 3. Do what was confirmed

- Add **one** reusable utility in the project's own idiom, next to its other
  shared styles, matching naming and formatting. Call it `label-inset` or
  the closest fit to the project's naming.
- Reuse the project's existing radius token where the container uses one,
  so the inset follows the radius if it changes; otherwise use `--radius`.
- Keep `calc()` resolving in the browser, so it works with any radius set
  at runtime.
- Use padding on the label (or its wrapper), not a transform or a negative
  margin, so wrapping and truncation still work.
- No new dependencies or build steps.
- Replace only the confirmed rows. Don't move anything inside the
  container.

**Verify** with the project's own checks, then confirm one label's computed
inset: 24px radius → 7.03px; 16px → 4.69px; 12px → 3.51px.

**Report** the utility and how to use it, and the places you changed.
