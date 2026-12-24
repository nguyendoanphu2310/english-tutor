---
title: A local voice tutor that answers in 7 seconds instead of 16
date: 2026-12-19
project: english-tutor
tags: [voice, llm, latency, speech-recognition]
status: draft
links:
  task: docs/tasks/2026121901-multi-language-practice.md, docs/tasks/2026121902-barge-in-merge-turn.md, docs/tasks/2026121903-faster-first-reply.md, docs/tasks/2026121904-pronunciation-feedback.md, docs/tasks/2026121905-vietnamese-help-and-text-chat.md
  pr: none
  lesson: L-20261219-01
---

## Context

english-tutor is a voice conversation tutor that runs on one PC. The browser records speech, a Node
server transcribes it with Whisper, a local LLM writes a reply and a correction, and Kokoro reads
the reply aloud. The goal was to make it usable for real practice: more languages, a shorter wait,
and a way forward when the learner gets stuck.

## Problem

- **Slow.** The median time from sending the audio to having a reply to play was 16.5 s.
- **No interrupting.** A short pause ended the turn, and the microphone stayed off until the tutor
  had finished speaking.
- **Vietnamese was misheard.** A learner who fell back to Vietnamese got invented English, such as
  "Thank you very much for watching and I will see you next time."
- **Slower from the sixth turn.** Every turn then spent 7.5–8.7 s re-reading the prompt.

## Root cause

- **Latency:** each request started new Python processes and loaded the speech models again
  (measured: 3.3 s for Whisper, 1.2 s for Kokoro). The server also waited for the whole LLM answer,
  7.5–11.4 s, although the correction was usually longer than the reply.
- **No interrupting:** the page paused voice detection when speech ended and only restarted it when
  the reply had finished playing.
- **Vietnamese:** the `base.en` Whisper model only knows English.
- **Sixth turn:** the history kept a sliding window of five turns. Dropping the oldest message on
  every turn changed the start of the prompt, so the LLM had to process 801–829 tokens again.

## What we did

- **Kept the speech models loaded** in one long-lived Python worker that talks over stdin/stdout.
  An HTTP worker would have added a port and a lifecycle to manage.
- **Streamed the LLM answer** and started speech as soon as the `reply` field was complete; the
  correction follows. Two separate LLM calls were rejected because the prompt would be processed
  twice.
- **Let the learner interrupt.** Voice detection stays on. New speech cancels the turn, is merged
  with the previous audio and is answered as one turn, with one user message in the history.
- **Accepted Vietnamese and typed messages.** The multilingual `base` model detects the language,
  and `small` transcribes Vietnamese. The tutor then shows how to say it in the practice language.
- **Trimmed the history in batches:** it grows to 12 turns, then is cut to 5.
- **Added** Chinese, French and Spanish, and feedback on mispronounced English consonants.

| Measure | Before | After | Method |
|---|---|---|---|
| Time until reply audio is ready | 16.5 s | 6.7 s | median of 5 synthetic WAV files, same LLM setup |
| Whole turn, with correction | 16.5 s | 9.3 s | same runs |
| LLM prompt processing after turn 5 | 7.5–8.7 s | 0.7–1.3 s, 11.5 s on the turn that trims | per turn, on the 35B model |
| Vietnamese words wrong, out of 91 | 19 (`base`) | 8 (`small`) | 8 synthetic sentences, comparing the two models |

Vietnamese support came after the latency measurements and raised the listening step from 0.7 s to
1.1–1.3 s. The total was not measured again under comparable conditions.

On synthetic voices, the pronunciation check raised 2 false alarms in 400 words. It caught 11 of 12
"th" → "t" errors, but only 5 of 16 "v" → "b" errors.

Not verified: the task files record no test with a human voice, a real microphone or loudspeakers.
Chinese is not working reliably: a sample sentence was transcribed wrongly, and it is not
established whether the synthetic voice or Whisper is at fault.

## Dead ends

- **Japanese.** The phonemizer read kanji as the words "Japanese letter", so a short sentence became
  7.96 s of meaningless audio. It was dropped.
- **A smaller LLM.** An 8B model that fits in video memory answered "no mistakes" on 3 of 4 sentences
  with obvious errors; the 35B model corrected all 4.
- **The int8 pronunciation model.** ONNX Runtime failed on the CPU with `NOT_IMPLEMENTED` for
  `ConvInteger`. Converting those weights from int8 to uint8 made it run.
- **Vietnamese help in the system prompt.** It was ignored when practising French and made every
  prompt longer. The instruction is now attached only to messages that contain Vietnamese.

## Lessons

- In a voice app, optimise the time to the first sound. Put the spoken field first in the LLM
  output and start speech when that field closes.
- A sliding history window can defeat prompt caching on every turn. Trim rarely and in batches.
- Test a tutor model on sentences with known errors before choosing it: `L-20261219-01`.
