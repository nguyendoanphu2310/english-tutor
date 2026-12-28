---
title: When the microphone hears the tutor
date: 2026-12-27
project: english-tutor
tags: [voice, shadowing, privacy]
status: draft
links:
  task: ../tasks/2026122702-technical-english-shadowing.md
  pr: none
  lesson: none
---

## Context

In shadowing, the learner starts speaking while the tutor is still talking. They need to hear the rest of the example and keep recording beyond its last word.

## Problem

A microphone can pick up the example itself. The tutor could end up evaluating its own pronunciation.

## Root cause

The recognizer transcribed a synthesized nine-word sample correctly with no human present. A separate simulation of delayed playback at 30% amplitude gave a correlation of 1.0 after aligning the delay. Neither experiment tells us how much playback reaches a real microphone.

## What we did

The browser keeps simultaneous takes for replay. For acoustic comparisons it opens the microphone after the example ends. In a synthetic test the checker located the /t/ from “store” where the expected “score” had /k/. Accuracy on human speech remains unmeasured.

## Dead ends

A matching transcript cannot establish who spoke. We left automatic feedback on overlapping speech disabled.

## Lessons

Include a playback-only recording in microphone tests. Check that it never earns credit, even when every word matches.

## Update 2026-12-28

With 20 simulated reflections and no speaker, a single correlation peak missed the replay. The worker reported 161 words per minute and four pronunciation errors. The added GCC-PHAT check looks for a cluster of delays. The same input now produces a retry without pronunciation feedback. Headless Chrome confirmed capture through the end of playback plus five seconds. Its simulated microphone cannot establish accuracy with a real speaker or headset.
