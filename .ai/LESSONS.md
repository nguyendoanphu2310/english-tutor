# LESSONS — what went wrong here, and what to do instead

> **Answers:** which mistakes were already made in this project?
> **Written by:** `capture-lesson` (LC-4, not binding).
> **Written when:** the Architect corrects something.
> **Routed from:** `.ai/CONTEXT.md` § 4.

```text
ID:          L-20261219-01
Class:       LC-4
Date:        2026-12-19
Trigger:     Qwen3VL-8B-Instruct-Q4_K_M was recommended as good enough for the tutor because it fits
             in VRAM; correction quality was never tested. The Architect tried it and found it clearly
             worse than Qwen4-35B-A3B. Measured afterwards on 4 sentences with obvious errors: the 8B
             answered "no mistakes" on 3, the 35B corrected all 4.
Root cause:  RC-6 — a quality claim was made from model size and speed alone.
Correction:  Before recommending a tutor LLM, run the real system prompt on sentences with known
             errors and report how many were caught, next to the speed.
Scope:       project:english-tutor
Status:      active
```
