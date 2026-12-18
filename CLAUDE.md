# CLAUDE.md

**Before any other tool call, read [.ai/CONTEXT.md](.ai/CONTEXT.md) § 0 and § 1.**

- § 1 is the classification gate: classify the request and say the mode out loud first.
- § 0 is the **only** load order in this repository: what else to read, by mode and risk tier.

Before writing any plan: [.ai/INVARIANTS.md](.ai/INVARIANTS.md). A plan that violates a locked
invariant is `INVALID` — stop and surface the conflict instead of working around it.

Once the mode is classified, the pipeline applies:
`create-task` → `implement` → `review` → `verify-change`, then `dev-journal` as the closing step.
A session outside the pipeline that found a root cause, shipped a change, made a design decision or
hit a dead end also runs `dev-journal`. Decide its one `Devlog:` line at the **first** of: opening a
PR (the line goes in the PR body, which follows `.github/pull_request_template.md`), the Architect
approving a decision, or your last reply before hand-off. Never wait for an "end of session".

**Corrections.** When the Architect corrects or rejects something you did — a wrong fact, a wrong
approach, an output sent back — run `capture-lesson` before going on, and put one line in that
reply: `Lesson: captured <ID>` or `Lesson: skipped — <reason>` (one-off, already recorded as
`<ID>`, or the right outcome was not stated: then ask for it instead of guessing). A correction
fixed in chat and not recorded is gone when the session ends, and a later eval has nothing to
test it with.

This file exists only to force that read. Claude Code auto-injects `CLAUDE.md`; it does not load
`AGENTS.md`, which is the entry point for other agents. Read `AGENTS.md` only where `CONTEXT.md`
routes to it.

**Do not put rules in this file, and do not restate the load order here or in `AGENTS.md`.**
`AI-OS/` owns how the AI works; `.ai/` owns what this project is, and `.ai/CONTEXT.md` § 0 the
load order; `AGENTS.md` owns repo conventions. A second copy of any of them drifts from the first.

`AI-OS/` is a vendored copy — never edit it inside this repo.
