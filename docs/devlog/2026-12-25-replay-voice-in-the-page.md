---
title: Replaying your own voice in a voice tutor without storing it
date: 2026-12-25
project: english-tutor
tags: [voice, browser, vad, privacy]
status: draft
links:
  task: ../tasks/2026122501-replay-voice.md
  pr: none
  lesson: none
---

## Context
A local voice conversation tutor: the browser detects speech, a Node server transcribes it, asks a local LLM and speaks the reply. Learners wanted to hear a reply again, and hear their own sentence back to compare pronunciation.

## Problem
The server deletes the learner's recording after each turn and the reply audio after 60 seconds, so there was nothing to replay.

## Root cause
Not a bug; a missing feature.

## What we did
Kept the audio in page memory as Blobs: the WAV the page already uploads, and a copy of the reply fetched as soon as it arrives. Keeping files longer on the server was rejected: it needs an API and leaves voice recordings on disk. Replay turns the microphone off and is locked while a turn is open, because pausing the voice activity detector discards speech in progress.

Checked in a browser with the real detector, speech recognition and LLM, using a simulated microphone. Not tried with a real microphone or speakers.

## Dead ends
None.

## Lessons
- In `@ricky0123/vad-web` 0.0.31, `MicVAD.start()` and `pause()` are not safe to overlap (from reading `real-time-vad.js`): queue them.
- A paused detector sends no end-of-speech event, so any "user is speaking" flag has to be cleared on pause.
- To test a mic flow without a person, replace `getUserMedia` with a Web Audio stream that plays a recording.
