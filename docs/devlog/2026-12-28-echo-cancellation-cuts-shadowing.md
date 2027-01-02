---
title: When echo cancellation deletes the learner
date: 2026-12-28
project: english-tutor
tags: [voice, browser, shadowing, debugging]
status: draft
links:
  task: ../tasks/2026122802-shadowing-keep-learner-voice.md
  pr: none
  lesson: none
---

## Context

A local English tutor has a shadowing mode. The learner talks along with a sample sentence, then replays the recording to hear their own rhythm.

## Problem

The recording was almost empty. A screen capture showed the sample playing in full. The replay held only scraps of 0.2 to 0.7 seconds, with about -97 dB between them. A quiet speaker would still have left room noise there.

## Root cause

The page opened the microphone with `echoCancellation: true` for every mode. That filter removes what the speakers play from what the microphone hears. In shadowing both voices overlap all the time, and the learner's voice was removed too.

Two observations support this. Reading after the sample used the same microphone settings and recorded clearly, because nothing was playing by then. After the filter was switched off for shadowing, the learner heard the whole sentence. Noise suppression was switched off in the same change, so its share is not established.

## What we did

Shadowing now asks for the microphone with `echoCancellation` and `noiseSuppression` set to false. The other modes keep their settings, since their recordings are analysed. Shadowing is never scored, so some of the sample leaking in does no harm to feedback.

Before, scraps of speech, measured from the screen capture. After, the full sentence, as reported by the learner. The new recording was not measured.

## Dead ends

Muted headless Chrome with a simulated microphone did not reproduce the fault, with echo added at two levels. Muting may leave the filter without a signal to compare against. That was not confirmed.

A switch between headphones and speakers was considered and dropped. It adds a choice, and speech over speakers could still be cut.

## Lessons

- Browser voice filters are tuned for calls. Turn them off when overlapping speech is the point of the recording.
- In a clean test with a simulated microphone, a feature can look finished. Try overlapping audio once with a real voice before closing the task.
