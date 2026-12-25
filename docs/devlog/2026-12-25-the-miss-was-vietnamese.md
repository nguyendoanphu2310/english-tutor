---
title: "Speak with the Miss with you": getting a speech recogniser to hear "Vietnamese"
date: 2026-12-25
project: english-tutor
tags: [voice, speech-recognition, whisper, llm]
status: draft
links:
  task: ../tasks/2026121906-better-english-recognition.md
  pr: https://github.com/nguyendoanphu2310/english-tutor/pull/4
  lesson: none
---

## Context
A local English tutor transcribes the learner with Whisper, answers with a 35B LLM and comments on pronunciation. The learner is Vietnamese.

## Problem
The learner sent a screen recording: the page showed "I want to speak with the Miss with you." and the replayed audio was something else.

## Root cause
- The sentence was most likely "I want to speak Vietnamese with you" (inferred, not confirmed by the learner). In the audio there is a pause of about 0.3 s before the word, its start is faint, and only "-mese" is loud.
- `base.en` and `small` both wrote "the Miss". With a previous line that mentioned Vietnamese, both got it right; with an unrelated line, both failed. The recogniser was never told what the conversation was about.

## What we did
- Passed the tutor's last reply, and two hint words, to Whisper as its prompt. Switched English from `base.en` to `small`.
- Asked the LLM for one more field, what the learner really said, and showed it when it differs from the transcript.
- Moved the pronunciation check to the end, so it compares the sounds with what was understood: a misheard "fishing" had produced advice on "beaching".

## Result
Words wrong, on the learner's own recordings: 18 of 38 before, 11 after. On a synthetic voice with typical sound mistakes: 49 of 339 before, 34 after. Recognition takes about 1.9 s instead of 0.6 s. The hint words never appeared in a sentence without them.

## Dead ends
- Bigger models: `distil-medium.en` and `large-v3-turbo` got 10 of 38 wrong, about the same, in 4.3 s and 8 s on this CPU.
- Correcting grammar against the "understood" sentence hid real mistakes: "I am very boring" silently became "bored" and was praised. The correction now looks at the original sentence.

## Lessons
- Context was worth about as much as a model ten times slower.
- A step that repairs input for one purpose can hide errors that another step exists to find.
- The hint words were chosen because of this one recording, so it proves nothing about other words.
