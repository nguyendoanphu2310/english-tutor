---
title: Why a voice tutor heard "practice" as "plastic", and then coached the wrong sound
date: 2026-12-25
project: english-tutor
tags: [voice, speech-recognition, whisper, pronunciation]
status: draft
links:
  task: ../tasks/2026121906-better-english-recognition.md
  pr: none
  lesson: none
---

## Context
A local voice conversation tutor: Whisper `base.en` transcribes the learner, a local LLM replies, and a wav2vec2 phoneme model points out mispronounced words. The learner is a Vietnamese speaker practising English.

## Problem
In a 42-second screen recording, the learner repeats one word. The page shows "plastic, plastic", then "Clack face." The learner confirmed the word was "practice". The pronunciation line told them "heard /r/, need /l/", which is wrong advice for "practice".

## Root cause
Two causes add up, plus one consequence.

- **The spoken sounds were closer to "plastic".** The phoneme model heard roughly `r a s t i (k)` in the first attempts: /s/ before /t/, and no final /s/. In the last attempt it heard `p r a x t e s`, nearly right, but with a gap of about 0.35 s between the syllables.
- **`base.en` picks a real word that fits.** On audio cut from the recording it gave "plastic plastic" again for the first attempts. It transcribed a synthetic voice saying "practice, practice" correctly. An isolated word gives it no context, and the app passes none.
- **Consequence:** the pronunciation check compares the sounds with the transcript, not with the word the learner meant. A wrong transcript therefore produces wrong coaching.

The microphone is not a likely cause: speech was loud, unclipped (peak -4.6 dB) and the background nearly silent.

Limits: the analysis used the recording's audio, not the WAV the app received. The last attempt came out as "Quack. Thanks." when re-run, not "Clack face."

## What we did
Diagnosis only; no code changed. Recommended building the planned single-word drill first ([2026122502](../tasks/2026122502-pronunciation-drill.md)): there the expected word is known, so nothing has to be guessed.

## Dead ends
Tried on the three clips of the learner's voice; none produced "practice":
- the larger `small` model, alone;
- the tutor's previous reply as context, with `base.en` and with `small`;
- "practice" itself as a hint word, with both models.

## Lessons
- Feedback computed against a transcript inherits the transcript's errors. For pronunciation coaching, get the intended word first.
- A phoneme model beside the speech recogniser shows whether the speaker or the recogniser moved the word; here it was both.
- Test a recognition fix on the real speaker's audio. More context reduced errors on a synthetic accent, but did not fix this word.
