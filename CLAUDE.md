# CLAUDE.md

## Classify before anything else

Say the answer out loud before the first tool call. Do not skip this because the request
looks obvious.

| What the human said | Mode |
|---|---|
| An explicit instruction to implement | Implementation |
| An explicit instruction to write a task or a plan | Spec-only |
| **Anything else** | **Spec-only** |

**Spec-only is the default and it is a hard rule, not a preference.** A request that merely
*sounds* like implementation — "fix this for me", "add X", "just do it" — is **not** permission
to edit a file. Write the plan, stop, ask.

Getting the mode wrong costs one round trip. Editing unasked pushes an unreviewed change into a
live system.

If you are already editing and realise no explicit instruction matched: **stop now**, say so, and
offer to convert the work into a plan.

## Reading large files

A file over roughly 30 KB is read with `grep` plus a line range, never whole. The read tool
truncates past its cap and says it showed a partial view — that notice is not optional to act on.

**Never edit a file you have only partially read.** Re-read the region you are changing first, or
`grep` for an anchor and read around it. A partial view cannot tell you whether what you are adding
is already there, or what you are about to overwrite.

## No Project Brain in this repository

There is no `AI-OS/` and no `.ai/` here, so **no task can be created**: `create-task` stops and asks
for `bootstrap-project` at Gate + brain first (`project-structure.md`, Architect 2026-12-16). Any
other run here — an answer, an explicitly requested edit — is a **degraded run**:

- Say so, in the first line of the report.
- Take constraints from the code and from the human. Mark them **INFERRED**, never KNOWN — a
  convention read off the code is a guess about intent.
- Never write "no constraints apply". The correct sentence is "no constraints were **declared**",
  and it is not the same sentence.
- **Do not invent an identifier scheme.** If the rules here are prose with no IDs, cite them as
  `file:line`. Numbering them yourself produces a citation that looks stable and is not: line
  numbers move, and every past reference then points somewhere else without ever looking wrong.
- Anything touching money, identity, authorization, personal data or irreversible state is HARD,
  and the risk floor is HIGH. Absent documentation raises risk; it never lowers it.

## Pipeline

Once the mode is classified: `create-task` → `implement` → `review` → `verify-change`, then
`dev-journal` as the closing step. A session outside the pipeline that found a root cause, shipped
a change, made a design decision or hit a dead end also runs `dev-journal`. Decide its one `Devlog:`
line at the **first** of: opening a PR (the line goes in the PR body, which follows
`.github/pull_request_template.md` where one exists), the Architect approving a decision, or your
last reply before hand-off. Never wait for an "end of session".

**Corrections.** When the Architect corrects or rejects something you did — a wrong fact, a wrong
approach, an output sent back — run `capture-lesson` before going on, and put one line in that
reply: `Lesson: captured <ID>` or `Lesson: skipped — <reason>` (one-off, already recorded as
`<ID>`, or the right outcome was not stated: then ask for it instead of guessing). A correction
fixed in chat and not recorded is gone when the session ends, and a later eval has nothing to
test it with.

Those skills carry the procedure. **They do not classify for you — this file does.** A skill is
loaded only when the model judges its description to match, so nothing in them runs unless
something already decided to reach for them.
