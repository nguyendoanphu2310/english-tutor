---
title: Keeping a practice box in reach when the chat scrolls the page
date: 2026-12-27
project: english-tutor
tags: [voice, ux, css]
status: draft
links:
  task: docs/tasks/2026122701-side-practice-input.md
  pr: https://github.com/nguyendoanphu2310/english-tutor/pull/5
  lesson: none
---

## Context
A local voice tutor shows the conversation as one long page. A small form lets the learner type a word and practise its pronunciation.

## Problem
The form sat at the top of the page. New messages scroll the page down, so the learner had to scroll all the way back up to practise a word.

## Root cause
The form was in normal page flow above the chat, and the page itself is what scrolls. Only the message box at the bottom was sticky.

## What we did
CSS only. From 920 px wide, the form is a fixed 240 px card to the right of the chat; the chat column shifts left when it cannot stay centred next to the card. Below 920 px there is no room at the side, so the form sticks to the top edge, except during a drill, when the status line needs that edge.

Checked in a browser with a 30-message chat at 1440, 960, 920, 919 and 375 px: the form stayed visible at the scroll positions tried, with no horizontal overflow.

## Dead ends
None.

## Lessons
- When the page is the scroller, a control used throughout a conversation needs its own fixed or sticky place.
- Two sticky elements cannot share one edge: decide which one yields, and when.
