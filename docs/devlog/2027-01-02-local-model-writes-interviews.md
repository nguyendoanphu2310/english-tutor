---
title: Getting a local model to stop asking the same interview
date: 2027-01-02
project: english-tutor
tags: [llm, prompt, interview]
status: draft
links:
  task: docs/tasks/2027010202-generated-interviews.md
  pr: none
  lesson: none
---

## Context
A local English tutor practises interviews with 10 fixed questions. The learner wanted the local model
(Qwen4-35B-A3B, 3-bit, on one desktop GPU) to write new interviews from a topic or a job description.

## Problem
A trial before planning gave good questions, but the same topic twice gave the same opening question
word for word and several near copies.

## Root cause
Each request started from nothing: the model could not know what it had asked before.

## What we did
The page stores every interview in the browser and sends up to 60 earlier questions as a list to avoid.
The server rejects exact repeats, missing questions and overlong ones, and asks once more before failing.
In 12 interviews, one topic four times and another twice, no question repeated an earlier one word for
word. Near copies were read by eye, not measured. Each interview took 15 to 26 seconds.

The list shows numbers instead of question text, because the learner should hear a question first.

## Dead ends
A nested list as the output format was planned. Six numbered pairs of plain fields did the same with the
checks that already existed.

## Lessons
- Try the real model on real inputs before writing the plan: the repetition showed up there.
- Give a generator its own earlier output when variety matters.
- Check what code can check (count, length, exact repeats) instead of trusting the prompt.
