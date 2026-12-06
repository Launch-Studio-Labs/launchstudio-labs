# Next.js template

This is a Next.js template with shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```

## Dictation Input

A normal text input or textarea with a microphone in its corner — the
layout of the Launch Studio portal's voice answers. People type as usual;
pressing the mic records (Voice Glow along the field, "Listening", the timer
and the mic picker underneath), and the transcript is written into the same
field.
Afterwards the corner button resets the answer with a confirm, a recap player
sits under the field, and a line inside the field lets people stop their
recordings being sent. Docs and playground:
https://labs.launchstudio.space/dictation-input (`/playground/dictation-input` for
the bare demo).

```tsx
// Wrap the field your form already has: Input or Textarea.
<DictationInput value={name} onValueChange={setName} onTranscribe={transcribe}>
  <Input value={name} onChange={(e) => setName(e.target.value)} />
</DictationInput>
```

**Installation → Prompt (the default tab).** The docs page has a **Copy prompt**
button. Paste the prompt into a coding agent: it points the agent at the
skill (`/skills/dictation-input/SKILL.md`) and the registry item
(`/r/dictation-input.json`), and the agent scans your repo, sends you a short
plan (registry or manual install, which fields, transcription, recordings
and privacy, env vars) and waits for your OK — then installs the component
and implements the frontend and backend. Nothing changes until you approve.

```text
Add the Dictation Input component from Launch Studio Labs to my app.

Skill (follow it): https://labs.launchstudio.space/skills/dictation-input/SKILL.md

Component (shadcn registry item): https://labs.launchstudio.space/r/dictation-input.json
```

The page builds the URLs from the host it is served on, so a pull-request
preview copies that preview's skill and registry URLs.

**Or install it yourself** through the registry:

```bash
npx shadcn@latest add https://labs.launchstudio.space/r/dictation-input.json
# a pull-request preview serves the same item at <preview-origin>/r/dictation-input.json
```

Or by hand: `npm install voice-glow @phosphor-icons/react`,
`npx shadcn@latest add button dropdown-menu popover`, then copy
`components/ui/dictation-input.tsx`, `components/ui/voice-waveform.tsx`,
`hooks/use-voice-recorder.ts` and `lib/voice-recording.ts`.

Optional looks: `fieldEffect` draws the voice inside the field (`glow`,
`level`, `dots`), each with its own motion while
transcribing; `buttonRadius` is `"auto"` (visually concentric with the
field: `min(R, max(R − inset, R / 2, 5px), button / 2)`), `"full"` or px.

To keep the skill in your agent instead:
`npx skills add https://github.com/Launch-Studio-Labs/launchstudio-labs/tree/main/skills/dictation-input`.
Its `references/` hold the details for doing it by hand too:
`install.md`, `component.md` (wiring, props, permissions), `server.md`
(OpenAI transcription route, storage, deleting audio, "don't send
recordings" end to end) and `scan.md`.

The glow is [Voice Glow](https://libraries.dev/voice) by Jakub Antalik, MIT
License, Copyright (c) 2026 Jakub Antalik — see `THIRD_PARTY_NOTICES.md`.

## Playground experiments

Components we are trying out and will probably never ship live in the
unlisted playground, at `/playground/experiments` (the index) and
`/playground/experiments/<id>`. They are noindex and are not part of the
docs, the docs sidebar, `registry.json`, `public/r` or `skills`.

To add one: put it in `components/experiments/<id>/` (its assets in
`public/experiments/<id>/`), then add an entry to
`components/experiments/registry.ts` (id, title, description, date added,
status, component). That gives it a sidebar link, an index row and a route.

The first experiment is the Image Cropper. Its AI fill calls
`app/api/image-fill/route.server.ts` (server build only; the static preview
has no server, so the demo uses a stand-in fill). The route is off by
default and spends OpenAI credits when on:

- `IMAGE_FILL_ENABLED=1` and `OPENAI_API_KEY`: both needed, else 503.
- `IMAGE_FILL_PER_HOUR` (default 10 per IP) and `IMAGE_FILL_PER_DAY`
  (default 50 in all): in-memory, per server instance, else 429.
- `OPENAI_IMAGE_MODEL` (default `gpt-image-2`), `OPENAI_IMAGE_QUALITY`
  (default `low`).

Only same-origin requests are accepted (403 otherwise). Whenever the route
says no, the demo falls back to the stand-in.
