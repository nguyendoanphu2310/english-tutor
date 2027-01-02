---
title: The speech recogniser was fixing my grammar before the tutor could
date: 2027-01-02
project: english-tutor
tags: [voice, speech-recognition, whisper, interview]
status: draft
links:
  task: docs/tasks/2027010201-interview-exercises.md
  pr: none
  lesson: L-20270102-01, L-20270102-02
---

## Context
A local English tutor gained interview practice: it asks a question aloud, the learner answers freely,
and the app corrects spelling, grammar and pronunciation without judging the content. The 10 questions
with follow-ups come from a recorded interview with an AI interviewer.

## Problem
In an end-to-end run the spoken answer was "Yesterday I deploy the new service and it crash". The
feedback said there were no grammar mistakes.

## Root cause
The transcript read "I deployed the new service and it crashed". Whisper had written correct English
instead of what was said. On 15 mistakes spoken by two synthetic voices, `small` kept 18 of 30.

## What we did
Interview answers are now transcribed after a short prompt made of ungrammatical sentences. It kept 24
of 30. The price: in 16 readings of correct sentences, 2 had one wrong word ("cache" as "cash"), against
0 before. The learner can edit the transcript before asking for feedback, and the page says why.
The same sentence then had its mistakes corrected. Real learner speech: not measured.

Answers over 30 seconds are cut at a pause before the phoneme model. In a 36-second synthetic answer it
found 3 of 3 planted mispronunciations and flagged 1 to 2 correct words out of 112.

## Dead ends
The smaller `base` model kept 21 of 30 mistakes, and 22 with the prompt: less than `small` with it.
A first version shipped sample answers with key points. It was dropped: the learner wanted questions only.

## Lessons
- Test feedback on speech from the sound, not from typed text: the recogniser can hide the mistakes.
- A recogniser's prompt sets its style, so a prompt with mistakes makes it keep more of them.
- Include correct answers in the test set, or over-correction goes unnoticed.
