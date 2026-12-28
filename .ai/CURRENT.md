# CURRENT — latest state

> **Answers:** what is in flight right now, and what is left on it?
> **Written by:** `implement` (on merge of its change) and `update-docs`; `create-task` reads it.
> **Written when:** a PR that changes behaviour, setup or this state merges into `main`. Overwrite; never append a log.
> **Routed from:** `.ai/CONTEXT.md` § 0 (Spec-only and Implementation).

**As of 2026-12-18** (bootstrap; all items KNOWN from reading the code at `main` `8d540c6` unless marked).

## What exists

- A working prototype of the voice talk loop: `server.js` (Express 5, CommonJS, 124 lines) and
  `public/index.html` (one page, inline script). Runtime path: `.ai/SYSTEM_MAP.md`.
- `public/libs/` holds a copied browser build of `@ricky0123/vad-web` and `onnxruntime-web`
  (79 files, including three Silero VAD `.onnx` models).
- `server.ts` exists and is empty.
- No tests, no build step, no lint. `pnpm test` is the npm placeholder and exits 1.

## Observed defects and risks (not yet tasks)

- `chatHistory` is one module-level array: every client shares one conversation, and it grows
  without bound (only the last 10 messages are sent, but the array keeps everything). From the 6th
  user turn on, `slice(-10)` cuts the system prompt, so the reply/correction JSON contract is no
  longer sent to the LLM.
- Each request spawns Python twice and reloads Whisper `base.en` and Kokoro from disk each time
  (INFERRED: this dominates latency; not measured).
- `llmRes.ok` is never checked; a non-200 or malformed LLM response throws inside `try` and returns
  a generic 500.
- `req.file` is not checked; a request without `audio` throws.
- If transcription throws, the uploaded file is left in `uploads/`.
- TTS output is written into `public/`, so it is publicly served until the 60 s cleanup timer.

## Accepted after practice on 2026-12-28

2026-12-27 · [Technical English practice](../docs/tasks/2026122702-technical-english-shadowing.md)
adds a separate dialog with local drafting, playback, recording and answer review.
Overlapping speech is replay-only pending real speaker and headset tests. Acoustic estimates
apply to separate readings. Accuracy with human speech and regression checks on live calls remain open.
