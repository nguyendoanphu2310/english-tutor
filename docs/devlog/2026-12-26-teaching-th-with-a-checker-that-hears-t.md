---
title: Teaching "th" with a checker that hears "t"
date: 2026-12-26
project: english-tutor
tags: [voice, pronunciation, wav2vec2, ux]
status: draft
links:
  task: ../tasks/2026122502-pronunciation-drill.md
  pr: https://github.com/nguyendoanphu2310/english-tutor/pull/4
  lesson: L-20261225-01, L-20261225-02, L-20261225-03
---

## Context
A local English tutor for a Vietnamese learner already commented on pronunciation, but the learner kept repeating the same mistakes. We added a drill: hear one word or phrase, read it back, repeat until it is right twice in a row.

## Problem
- The existing checker compares what a phoneme model (wav2vec2) writes down with the dictionary. On single words it was wrong too often: 59 of 140 correct synthetic words were reported.
- The first feedback was in phonetic symbols. The learner could not read them, so could not fix anything.
- Later, "think" said with an audible hiss was still reported as "tink".

## Root cause
- A short word alone gives the model no context: it wrote "cash" as something like "kɑsong".
- In "think", the learner hisses for 110 to 140 ms and then releases hard, right before the vowel. The model hears that release as t. Native speakers who release hard are reported too.

## What we did
- The text is known in a drill, so we ask which sound fits better, the right one or the ones it is usually confused with, instead of transcribing. The reading is scored after a fixed recorded sentence, which gives the model context.
- Feedback names one mistake at a time, in Vietnamese spelling, with what to do with the mouth and a drawing of the mouth (from `vocal-tract-viz`, with our own positions).
- When "th" is taken for t, we measure the hiss before the vowel. From 100 ms on, the reading passes with a hint to release more softly.

## Result
On real voices: 4 of 50 readings by native speakers are wrongly reported (5 before the hiss rule), and 17 of the learner's 20 deliberate mistakes are caught with the right sound. The learner's "think" now passes, with 140 ms of hiss; the deliberate "tink", with 10 ms, does not.

## Dead ends
- Asking the learner whether their own reading was right. Someone relearning a language cannot know; native recordings replaced that.
- Synthetic voices as the reference for correct speech: results did not carry over to new words and voices.
- The drawing library's own mouth positions: s looked like t, and r like sh.
- The first hiss measure looked for the loudest vowel nearby. In "she thinks" that could be the wrong word's vowel.

## Lessons
- When the expected answer is known, comparing alternatives beats transcribing.
- When a model confuses two sounds, one plain measurement of the audio can separate the cases it cannot.
- The 100 ms limit was chosen on these same recordings of one learner, so it still needs an independent check. A sound dropped in the middle of a word is also often missed: 2 of 8 caught in "experience".
