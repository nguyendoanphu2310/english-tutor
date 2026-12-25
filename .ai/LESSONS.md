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

```text
ID:          L-20261225-01
Class:       LC-4
Date:        2026-12-25
Trigger:     To decide whether the pronunciation checker raised false alarms, the learner was asked to
             listen to their own recordings and say which were wrong; acceptance criterion AC12 of
             2026122502 relies on the same judgement. The Architect: "I am relearning English, how
             would I know whether I am right or wrong?"
Root cause:  RC-6 — the learner's own opinion was used as the reference for pronunciation.
Correction:  Judge the checker against a reference that does not depend on the learner: recordings of
             native speakers (must pass), mistakes made on purpose (must be caught), or a measurement
             of the sound itself. Ask the learner only what they can know: is it usable, is it clear.
Scope:       project:english-tutor
Status:      active
```

```text
ID:          L-20261225-02
Class:       LC-4
Date:        2026-12-25
Trigger:     The drill panel answered a reading of "experience" with four lines such as "nghe như /ɪ/,
             cần /i/". The Architect: he cannot tell the IPA of the word nor how to say it right, so he
             cannot fix anything. The panel had been tested for showing the sound, not for being usable.
Root cause:  RC-6 — it was assumed that a learner reads IPA symbols; nobody had said so.
Correction:  Feedback to the learner says, in Vietnamese and without needing IPA, where in the word the
             mistake is and what to do with the mouth. Check it by reading the message as someone who
             knows no IPA: is the next action clear?
Scope:       project:english-tutor
Status:      active
```
