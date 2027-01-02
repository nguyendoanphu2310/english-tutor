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

```text
ID:          L-20261225-03
Class:       LC-4
Date:        2026-12-25
Trigger:     Installing the Engclaw .exe was recommended from its feature list and screenshots. The
             Architect: it is a 30-star repo, how can you be sure it is any good? Nothing about its
             author, age, installer build or signature had been checked.
Root cause:  RC-6 — a matching feature list was taken as enough reason to install a program.
Correction:  Before recommending a third-party program or package, check and report: its age, who
             maintains it, how the download is built, whether it is signed, and independent reviews.
             State what stays unknown, and offer a way to try it in isolation.
Scope:       project:english-tutor
Status:      active
```

```text
ID:          L-20270102-01
Class:       LC-4
Date:        2027-01-02
Trigger:     The Architect offered a reference video of an AI interview to get advice on interview
             practice. The reply planned to compare the other company's app features with ours. The
             Architect: not asking to copy their features; wants the interview content saved as
             interview exercises to practise later.
Root cause:  RC-9 — "for reference" did not say what to take from the material, and one reading was
             chosen without asking (R-09).
Correction:  When the Architect hands over reference material, say in one line what will be taken from
             it (its content, or how the product works) and ask when the request fits both, before
             analysing it.
Scope:       project:english-tutor
Status:      active
```

```text
ID:          L-20270102-02
Class:       LC-4
Date:        2027-01-02
Trigger:     Asked to save the interview content as exercises, the work also rewrote the answers in the
             recording into model answers and asked for seven details to be confirmed. The Architect: no
             private version is needed; the questions are reference for the local model to create other
             interviews, the learner works out the answers, the app only corrects the English.
Root cause:  RC-7 — material was used beyond the request, and the plan mentioned it without asking for it
             as a separate decision.
Correction:  Interview exercises hold questions only. Do not write answers for the learner or judge their
             technical content; feedback covers what was misheard or misspelt, pronunciation and grammar.
             Ask separately before turning a person's own words into project content.
Scope:       project:english-tutor
Status:      active
```
