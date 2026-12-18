# CONTEXT — english-tutor router

> **Answers:** where do I start, and what do I read for this task?
> **Written by:** `bootstrap-project`; then whoever changes the `.ai/` layout or the routing.
> **Written when:** at bootstrap, and in the same PR that adds, removes or renames a `.ai/` document.
> **Routed from:** `CLAUDE.md` (committed).

A local English-conversation tutor: the browser records speech, a Node server transcribes it,
asks a local LLM for a reply plus a correction, and speaks the reply back
(see [SYSTEM_MAP.md](SYSTEM_MAP.md)).

## 0. Load order — the only one in this repository

A route naming a section is read as that section: `grep -n '^#' <file>`, then read the range.
Do not read § 2–4 of this file unless the request needs them.

`AI-OS/` is git-ignored (public repo): it exists only in a local clone, copied whole from the
AI-OS source. Missing `AI-OS/` → stop and ask for it; do not work without it.

| Mode | Read, in order |
|---|---|
| **Answer-only** (a question, no file change) | `AI-OS/README.md`, `AI-OS/CORE/RULES.md`, this file § 0–1, then only what the question needs |
| **Spec-only** (task / plan) | the above, then § 2 rows that match, then `.ai/INVARIANTS.md` and `.ai/CURRENT.md` |
| **Implementation** | the Spec-only set, plus the approved task file and `AI-OS/ENGINEERING/CODING_STYLE.md` |

Risk tier MEDIUM+ or unfamiliar area: add `AI-OS/CORE/THINKING_STYLE.md` and
`AI-OS/CORE/DECISION_POLICY.md` (`AI-OS/README.md` § 3).

## 1. Classification gate

Say the mode out loud before the first tool call.

| What the human said | Mode |
|---|---|
| An explicit instruction to implement | Implementation |
| An explicit instruction to write a task or a plan | Spec-only |
| A question | Answer-only |
| **Anything else** | **Spec-only** |

"Fix this", "add X", "just do it" is **not** permission to edit a file. Write the plan, stop, ask.

## 2. Routing — kind of work → documents

| Work touches | Read |
|---|---|
| The talk loop: recording, `/api/talk`, STT, LLM call, TTS | `.ai/SYSTEM_MAP.md` |
| Module layout or a new module | `.ai/BOUNDARIES.md` |
| Anything that may reverse a past choice | `.ai/DECISIONS.md` |
| Where a `docs/` file goes | `docs/HOW_TO_USE.md` |

## 3. Unknowns (open, 2026-12-18)

Not answerable from the code; each needs the Architect.

1. **Verification gate.** `pnpm test` exits 1 by design (`package.json` placeholder). No build
   step, no tests. Until one is named, every change is reported *not verified*.
2. **Stack direction.** `server.js` is CommonJS JavaScript; `server.ts` is an empty file. Is a
   TypeScript migration intended, and which file is authoritative?
3. **LLM server.** `server.js` calls `http://localhost:9931/v1/chat/completions`. Which server and
   model? `chat_template_kwargs.enable_thinking` suggests a Qwen3-family model on llama.cpp or
   vLLM — INFERRED.
4. **Single user or many?** `chatHistory` is one module-level array shared by every client. Is
   single-user-on-one-machine a binding assumption, or an accident?
5. **Network exposure.** The server listens on `0.0.0.0:3000`. Is LAN access (e.g. from a phone)
   intended?
6. **Python runtime.** STT and TTS spawn `python -c …` per request; models are loaded on every
   call; Kokoro model files are resolved from the process cwd. Which Python environment and model
   download steps are expected?

## 4. Layout of `.ai/` (read only when changing the layout)

| Document | Status |
|---|---|
| `CONTEXT.md` | this file |
| `CURRENT.md` | present |
| `SYSTEM_MAP.md` | present |
| `INVARIANTS.md`, `DECISIONS.md`, `BOUNDARIES.md` | present, declared empty |
| `PROJECT_MAP.md` | absent: four top-level files, nothing to map. Create when a second module appears |
| `ARCHITECTURE.md` | absent: stack facts fit in `SYSTEM_MAP.md` until a data store or deploy shape exists |
| `CONSTRAINTS.md` | absent: no convention confirmed by the Architect (§ 3) |
| `REQUIREMENTS.md`, `LESSONS.md` | absent: owner-written / written by `capture-lesson` on first lesson |

Names follow the AI-OS deployment register (`ai-layout`).
