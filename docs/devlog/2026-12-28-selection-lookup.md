---
title: When a successful lookup returns two empty fields
date: 2026-12-28
project: english-tutor
tags: [pronunciation, debugging]
status: draft
links:
  task: ../tasks/2026122801-selection-tooltip.md
  pr: none
  lesson: none
---

## Context

Selecting a phrase asks a local language model for its meaning and a speech worker for IPA.

## Problem

The running server returned HTTP 200 for both test phrases. Neither response contained anything a learner could use.

## Root cause

The endpoint returns whatever fields are available when its 15-second timer expires. Both fields were empty after 15,047 ms and 15,009 ms. The cause of the missing worker response remains open.

## What we did

We compared the running service with a fresh process. The fresh process displayed both fields for “give up” and retained the IPA for “bank” when translation timed out.

## Dead ends

The model list was available even while a completion request returned a loading error.

## Lessons

Check the rendered fields separately. Record completion time for each source before changing a shared deadline.

## Update 2026-12-28

The running Node process predated the latest lookup changes. We restarted it after adding incremental responses and shortening the translation prompt. Chrome showed IPA while the translation was pending and completed “bank” in 1,451 ms. “Give up” also returned both fields. The old worker's missing response remains unexplained. Touch selection and physical audio devices still need a separate check.
