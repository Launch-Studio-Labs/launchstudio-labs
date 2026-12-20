---
name: autofill-review
description: Review every form field in a project for browser autofill and password managers (Chrome, Safari, Firefox, 1Password, iCloud Keychain, Bitwarden, Dashlane), using the autofill basics from Launch Studio Labs (email, sign in, new passwords, one-time codes, payment cards, contact details, delivery and billing addresses, and fields that should be left alone). Scans read-only, reports a short table sorted by importance (must, should, minor) with the exact attribute fix for each field, waits for approval, then applies only the approved fixes without changing how anything looks. Use when asked for an autofill review, a form audit, to make forms work with password managers, or when sign in, checkout or OTP fields do not fill.
---

# Autofill review

You are reviewing the form fields in the user's project so that browsers and
password managers fill them correctly. Docs:
https://labs.launchstudio.space/autofill

## The rule

Browsers and password managers decide what goes in a field by reading its
`autocomplete`, `type`, `name`, `id` and `<label>`, and the `<form>` around
it. `autocomplete` is the one they trust most. Eight things, in this order.
Nothing else is in scope.

1. **Email**: `type="email"`, `autocomplete="email"` (or `username` when it
   is the sign in name), `autocapitalize="none"`, `spellcheck="false"`.
2. **Sign in**: the username or email field has `autocomplete="username"`,
   the password has `type="password"` and `autocomplete="current-password"`,
   both in one `<form>` with a real submit button.
3. **New password**: sign up, change password, reset password and confirm
   password fields use `autocomplete="new-password"`, so the manager offers a
   strong password and saves it. Password rules go in `minlength`,
   `maxlength` and `passwordrules`, not only in helper text.
4. **One-time code**: the slots (usually six) carry
   `autocomplete="one-time-code"` and `inputmode="numeric"`, and take a whole
   code at once from SMS autofill, an authenticator or a paste, so it fills
   every slot in one go. Keyboard focus, backspace and arrows move between
   slots. A hand-rolled input that misses this is replaced with an
   established OTP primitive.
5. **Payment card**: `cc-name`, `cc-number`, `cc-exp` (or `cc-exp-month`
   and `cc-exp-year`), `cc-csc`, with `inputmode="numeric"` on number and
   code. Never `type="number"`.
6. **Contact details**: `name` (or `given-name` and `family-name`), `tel`
   with `type="tel"`, `organization`, and `email` as in rule 1.
7. **Delivery and billing address**: `shipping` or `billing` in front of
   every address token (`shipping address-line1`, `shipping address-line2`,
   `shipping address-level2` for the city, `shipping address-level1` for the
   state or region, `shipping postal-code`, `shipping country`). Postal codes
   stay `type="text"`.
8. **Fields to leave alone**: search boxes, filters, coupon and promo codes,
   chat and comment boxes and admin fields about other people do not get
   filled with the user's own details or passwords.

## How you work

1. **Scan** the project. Read-only.
2. **Report** a short table, sorted by importance. Then **stop and wait**.
3. **Wait** for approval: `all`, `must only`, or numbers.
4. **Fix** only what was approved, re-check, and report.

Nothing is written before approval. Silence or a question is not approval.

## 1. Scan

Read-only. Do not edit, format or install anything.

Find every field: `<input>`, `<select>`, `<textarea>` in HTML, JSX and TSX,
Vue, Svelte and Astro templates, and the project's own wrappers around them
(a shadcn `Input`, a form library `Field` or `Controller`, a design system
`TextField`, a masked input, a phone or card input from a package). Follow a
wrapper to the element it renders, and check that it passes `autocomplete`,
`type`, `name`, `inputMode` and the rest through to it. A wrapper that drops
them breaks every form that uses it, so it counts as one finding.

Work out what each field is for from its label, placeholder, `name`, `id`,
validation and the form around it (sign in, sign up, checkout, account,
settings, search). Then look for:

**Email**

- `type="text"` or no type on an email field.
- No `autocomplete`, or `autocomplete="off"`.
- On a sign in form, `email` instead of `username`. Use `username` there:
  it is what password managers pair with the password.
- `autocapitalize` and `spellcheck` left on, so phones capitalize the first
  letter and underline the address.

**Sign in**

- Password with `autocomplete="off"`, `new-password`, or none.
- A fake password field: `type="text"` masked with CSS
  (`-webkit-text-security`) or a script that swaps characters for dots.
  Managers only fill and save `type="password"`.
- Username with no `autocomplete="username"`, or no username field at all
  on a password-only step. On a two-step sign in, the password step keeps a
  hidden username field with the value and `autocomplete="username"`, so the
  manager saves the pair.
- Fields outside a `<form>`, a submit done by a click handler on a `div`,
  or a form that never fires `submit` (managers offer to save on submit).
- A show password button that changes the field to `type="text"` and back
  is fine, as long as it returns to `type="password"` before submit.

**New password**

- `current-password` or no `autocomplete` on sign up, change, reset or
  confirm fields. The manager then offers the old password instead of a new
  one. The current password field on a change password form stays
  `current-password`.
- Paste blocked on password or confirm fields (`onPaste` with
  `preventDefault`).
- Rules only in helper text. Add `minlength`, `maxlength`, and for Safari
  `passwordrules`, so the suggested password is accepted first time (see
  the reference below).

**One-time code**

- No `autocomplete="one-time-code"`.
- `type="number"`: drops leading zeros, adds spinners and ignores
  `maxlength`.
- Keep the slots. Multi-slot inputs are fine and expected; never suggest
  collapsing them into one plain text field. Check that the slot input:
  - has `autocomplete="one-time-code"` and `inputmode="numeric"` on the
    element that receives focus first (or on its one hidden input);
  - takes a full code: iOS and macOS put the whole code into the focused
    field, and a paste arrives as one string, so a slot with `maxlength="1"`
    and no handler keeps the first digit and drops the rest;
  - moves focus on its own: forward as digits arrive, back on backspace, and
    with the arrow keys;
  - reads as one field to a screen reader, with one label for the group.
- A hand-rolled set of one-digit inputs that fails any of these: recommend
  replacing it with an established OTP primitive rather than patching it,
  because autofill, paste, focus and accessibility are easy to get wrong
  together. Use what the project already has; otherwise, for React:
  - Base UI OTP Field: https://base-ui.com/react/components/otp-field
    (shadcn's input is built on Base UI)
  - Radix One-Time Password Field:
    https://www.radix-ui.com/primitives/docs/components/one-time-password-field
  - input-otp: https://input-otp.rodz.dev/
  - For Vue, Solid or Svelte, Ark UI Pin Input:
    https://ark-ui.com/docs/components/pin-input
- A primitive that is already in use but not passed
  `autocomplete="one-time-code"` (where it does not set it itself) is a
  one-line fix, not a replacement.
- If the project sends the code by SMS, the message can end with
  `@example.com #123456` (the site's domain, then the code) so the phone
  offers it only on that site. Mention it as a note; do not change the SMS.

**Payment card**

- Card fields without `cc-*` tokens, or with only `name="card"`.
- `type="number"` on the card number, expiry, CVC or postal code.
- Expiry split into two fields marked `cc-exp`, or one field marked
  `cc-exp-month`. Split fields use `cc-exp-month` and `cc-exp-year`; one
  `MM/YY` field uses `cc-exp`.
- Card name marked `name` instead of `cc-name`.
- A custom `<div>` dropdown for expiry month, year or country. Autofill
  only fills native `<input>` and `<select>`.
- Card fields from a hosted payment iframe (Stripe Elements, Adyen,
  Braintree): leave them. Autofill is handled inside the iframe. Check only
  the fields the project renders itself.

**Contact details**

- Name, phone or company fields with no `autocomplete` or with invented
  values such as `autocomplete="fullname"` or `"phone"`. Invalid values are
  ignored.
- Phone as `type="number"` or `type="text"`. Use `type="tel"`,
  `autocomplete="tel"` (or `tel-national` when the country code is a
  separate field, with `tel-country-code` on it).
- One name field marked `given-name`, or split fields both marked `name`.

**Delivery and billing address**

- Address fields with no `autocomplete`, so the browser guesses from `name`
  and `id` and often puts the city in the state field.
- No `shipping` or `billing` section when the page has both, so one fills
  over the other. A form with more than one address of the same kind uses
  `section-<name>` in front, for example `section-gift shipping
  postal-code`.
- `street-address` on a single-line `<input>`. It is meant for a
  `<textarea>`; single-line street fields use `address-line1` and
  `address-line2`.
- `type="number"` on the postal code, which drops the leading zero
  (`02134` becomes `2134`).
- A custom `<div>` dropdown for country or state with no native
  `<select>`, hidden or not, that autofill can set. Use `country` (the code)
  on a `<select>` with ISO codes as values, `country-name` on a text field.

**Fields to leave alone**

- Search, filter, coupon, promo, gift card, chat, comment and "invite by
  email" fields that a password manager or the browser fills with the user's
  own details. They usually match because their `name`, `id` or label
  contains `user`, `email`, `login`, `code` or `name`.
- Fix: `type="search"` for search boxes, `autocomplete="off"`, and the
  manager hints `data-1p-ignore`, `data-lpignore="true"`,
  `data-bwignore` and `data-form-type="other"`. Rename a misleading `name`
  or `id` when that is safe for the backend.
- Admin and settings fields about another person (editing a teammate's
  email, setting a user's temporary password) use `autocomplete="off"` and,
  for passwords, `new-password`, so the admin's own saved login is not
  filled in.

**Everywhere**

- `autocomplete="off"` or random strings (`autocomplete="nope"`) on a form
  or field that holds the user's own sign in, contact, address or payment
  details. Chrome ignores `off` on address fields anyway, and managers fill
  anyway or fail silently. Remove it there.
- `autocomplete` on the `<form>` that turns off every field inside it.
- Fields with no `<label>`, or a label not tied to the field (`for` and
  `id`, or the field inside the label). A placeholder is not a label: it
  vanishes on fill and browsers weigh it less.
- Duplicate `id`s, or the same `name` reused for different fields in one
  form.
- Controlled inputs (React, Vue) that ignore autofill: no `onChange` or
  `onInput` listener updating state, state read only on `keydown`, or a
  value reset on blur. Autofill fires `input` and `change`; anything that
  only watches keys loses the value at submit.
- Fields rendered only after a click, or replaced on every render with a new
  `key`, so the filled value is thrown away.

Note the file and line for each finding. If the same problem repeats (a
wrapper, a shared form component), list it once with a count and the shared
source.

## 2. Report

One message. Keep each cell to a few words. Sort the rows by importance,
must first.

```markdown
**Autofill review** (nothing changed yet)

| #   | Importance | Category     | Field              | Where             | Why                         | Fix                                               |
| --- | ---------- | ------------ | ------------------ | ----------------- | --------------------------- | ------------------------------------------------- |
| 1   | 🔴 Must    | New password | Sign up password   | `signup.tsx:31`   | Manager offers old password | `autocomplete="new-password"`                     |
| 2   | 🔴 Must    | Payment card | Card number        | `checkout.tsx:58` | Not filled, zeros dropped   | `type="text" inputmode="numeric" autocomplete="cc-number"` |
| 3   | 🟡 Should  | Address      | Postal code        | `address.tsx:22`  | Leading 0 dropped           | `type="text" autocomplete="shipping postal-code"` |
| 4   | ⚪ Minor   | Leave alone  | Search box         | `header.tsx:12`   | May get a login popup       | `type="search" autocomplete="off" data-1p-ignore` |

Reply **all**, **must only**, or the numbers you want (e.g. "1, 3, 5").
```

**#** numbers the rows from 1 in the order shown, so the user can approve by
number.

**Importance** is the colored circle and its word together, never the
circle alone:

- 🔴 **Must**: sign in, sign up, payment or OTP does not fill or fills the
  wrong thing (missing or wrong `autocomplete` on those fields, a fake
  password field, `type="number"` on a card, code or postal code, a wrapper
  that drops the attributes, a controlled input that loses filled values,
  `autocomplete="off"` on the user's own details).
- 🟡 **Should**: it fills, but by guesswork or with friction (contact and
  address fields without tokens, no `shipping` or `billing` section, missing
  `inputmode`, no `<form>` or label, no `passwordrules`, email capitalized on
  phones, a search box that gets a login popup).
- ⚪ **Minor**: you could not confirm it from the code, or it looks like a
  deliberate choice the user may want to keep.

**Category** is the rule the row belongs to, in exactly these words: Email,
Sign in, New password, One-time code, Payment card, Contact, Address,
Leave alone, Form.

**Where** is the file name and line only, without folders, so the column
stays narrow. Add the parent folder only when two files share a name.

If nothing fails, say so and list the forms you checked.

Then end your turn. Change nothing.

## 3. Wait for approval

- `all`: every row.
- `must only`: only the rows marked Must.
- Numbers such as `1, 3, 5`: only those rows.

Anything else, including silence, a question, or "looks good", is not
approval. Answer the question and wait again.

## 4. Fix and re-check

- Apply only the approved rows.
- Change attributes, not looks. Keep the component structure, class names,
  styles and validation. No new dependencies, except an OTP primitive the
  user approved (see below).
- Prefer the shared source. Fix a wrapper once (pass `autoComplete`,
  `type`, `inputMode`, `name` and the rest through to the element) instead of
  patching every form.
- In JSX the attributes are `autoComplete`, `inputMode`, `autoCapitalize`,
  `spellCheck={false}`, `minLength`, `maxLength`. `passwordrules` stays
  lowercase.
- Keep `name` values the backend reads. Change a `name` or `id` only to stop
  a false match (rule 8) and only when nothing else reads it; otherwise
  rely on `autocomplete` and the ignore hints.
- When `type="number"` becomes `type="text"`, add `inputmode="numeric"` and
  keep any validation as a `pattern` or in the existing validator, so the
  phone keyboard and the checks stay the same.
- Replacing a hand-rolled OTP input with a primitive is a fix like any
  other: only when approved, keeping the slot count, the styling and the
  submit handler. If the user does not approve a new dependency, add the
  missing attributes and a paste and `input` handler that spreads a full
  code across the slots instead.
- When a field is moved into a `<form>`, prevent the default submit in the
  existing handler so the page does not reload.

### Reference

The tokens, in the order a form usually asks for them. Use these exact
values; anything else is ignored.

```html
<!-- Sign in -->
<input type="email" name="email" autocomplete="username"
  autocapitalize="none" spellcheck="false">
<input type="password" name="password" autocomplete="current-password">

<!-- Sign up, change or reset password -->
<input type="password" name="new-password" autocomplete="new-password"
  minlength="12" passwordrules="minlength: 12; required: lower; required: upper; required: digit;">

<!-- One-time code: what a slot input renders under the hood. Prefer a
     primitive (Base UI, Radix, input-otp) that does this for you. -->
<input type="text" name="code" autocomplete="one-time-code"
  inputmode="numeric" pattern="[0-9]*" maxlength="6">

<!-- Contact -->
<input type="text" name="name" autocomplete="name">
<input type="email" name="email" autocomplete="email"
  autocapitalize="none" spellcheck="false">
<input type="tel" name="phone" autocomplete="tel">
<input type="text" name="company" autocomplete="organization">

<!-- Delivery address (billing: swap shipping for billing) -->
<input type="text" name="address1" autocomplete="shipping address-line1">
<input type="text" name="address2" autocomplete="shipping address-line2">
<input type="text" name="city" autocomplete="shipping address-level2">
<input type="text" name="region" autocomplete="shipping address-level1">
<input type="text" name="postal" autocomplete="shipping postal-code">
<select name="country" autocomplete="shipping country">...</select>

<!-- Payment card -->
<input type="text" name="cc-name" autocomplete="cc-name">
<input type="text" name="cc-number" autocomplete="cc-number"
  inputmode="numeric">
<input type="text" name="cc-exp" autocomplete="cc-exp" placeholder="MM/YY">
<input type="text" name="cc-csc" autocomplete="cc-csc" inputmode="numeric">

<!-- Leave alone -->
<input type="search" name="q" autocomplete="off"
  data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other">
```

**Re-check** the same eight items on what you changed, and run the project's
own checks (lint, types, tests). If the project has a dev server, open the
changed forms and confirm the browser offers the right suggestion on each
field.

**Report** each approved row as fixed or not, with the attribute change
(for example "card number: `type="number"` to `type="text"
inputmode="numeric" autocomplete="cc-number"`"), and any row you could not
fix and why.
