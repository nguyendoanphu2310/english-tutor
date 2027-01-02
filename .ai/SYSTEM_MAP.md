# SYSTEM_MAP — how a request travels

> **Answers:** how does one spoken turn travel, end to end?
> **Written by:** `bootstrap-project`, then any stage that verifies a change to the path.
> **Written when:** a PR that changes a step, a process boundary, a port or a model merges.
> **Routed from:** `.ai/CONTEXT.md` § 2.

Verified by running it on branch `claude/multi-language-barge-in`, 2026-12-19.

### Technical English practice (2026-12-27)

`public/studio.js` pauses conversation VAD through the mic queue. The modal owns playback,
MediaRecorder and the last local take. For guided practice the take retains the exact sample
WAV in memory. Replaying it pauses the take and preserves the feedback without another
request. Changing part or speed, starting a new take or leaving clears both recordings.
Shadowing records before playback and
stops on demand or 5 s after playback ends. Its recording stays in the browser. Only shadowing opens
the microphone without echo cancellation and noise suppression, so it needs headphones. Separate
reading starts after playback. Reading and free answers stop after at most 60 s.
Requests to `/api/practice/{draft,sample,read,answer,review}` bypass talk
history, Drill, uploads and SAVE_RECORDINGS. Draft and review send explicit input only to
the local LLM. Sample returns inline WAV. Read and answer send mono 16 kHz PCM via base64
JSON to the worker. For read, the worker checks the ID and text against its latest synthetic
sample in RAM. Direct correlation and clustered GCC-PHAT peaks in shadow_metrics.py flag
possible replay before transcription or phoneme feedback (≤30 s). Real-room accuracy is unverified.
Cancel aborts fetch and discards late results. Already dispatched worker jobs may finish.

The "Phỏng vấn" source (2027-01-02) lists the questions in `public/interview.json`, each with a
follow-up and no sample answer. The question is spoken through `sample` with its text hidden. `answer`
with `interview: true` tells Whisper to expect mistakes (`MISTAKES` in recognition_prompt.py), because it
otherwise writes corrected grammar. `/api/practice/interview` takes the transcript the learner checked
and the same recording. It returns `language` (spelling, grammar, corrected answer, from the LLM) and
`mistakes` (`pronounce_answer` in the worker); either is null when that half failed. Content is never
judged. `/api/practice/questions` asks the LLM for a new interview on a given topic: 6 questions with
follow-ups, in the style of `public/interview.json`. It gets up to 60 earlier questions to avoid and one
retry. The server keeps nothing: the page stores interviews in localStorage (`generatedInterviews`), so
they belong to one browser. The phoneme model gets recordings over 30 s in pieces cut at a pause, in conversation too.

### Conversation

```text
Browser (public/index.html)
 1  MicVAD (vad-web + onnxruntime-web, Silero model from /libs) detects end of speech (2 s pause)
 2  segments of the turn merged → 16-bit PCM WAV; the mic stays on (off during playback if the
    barge-in switch is off)
 3  POST /api/talk  multipart: language, then replaceTurns + audio, or text (typed message)
        │
Node (server.js, Express 5, :3000 on 0.0.0.0)          response = one JSON event per line
 4  multer writes the file to uploads/ (deleted when the turn ends)
 5  STT (skipped for text): speech_worker.py `transcribe` (faster-whisper; `base` detects the
    language; small for English and Vietnamese, base for the others). The tutor's last reply and, for
    English, a few hint words (recognition_prompt.py) tell it what to expect. SAVE_RECORDINGS=1 keeps
    the WAV and the text in recordings/talk/ (git-ignored)
                                                         → heard {turnId, userText}
 6  waits for the previous turn to be saved or dropped; language change clears `turns`;
    a turn listed in replaceTurns is left out
 7  LLM: POST http://localhost:9931/v1/chat/completions, stream
        system prompt + remembered turns + this one (Vietnamese in it → help note appended); expects {"reply", "understood", "correction"} in that order
 8  TTS as soon as "reply" is complete: speech_worker.py `speak` (Kokoro)
        → public/reply_<ms>.wav (deleted after 60 s)     → reply {reply, audioUrl}
 9  whole answer received: turn saved                    → understood {text} if the LLM thinks words
                                                           were misheard, then correction
    then, English only: speech_worker.py `pronounce` (pronunciation.py, wav2vec2 phonemes vs espeak),
    against what the LLM understood                      → pronunciation {mistakes}, done
        │
Browser
10  plays the reply, adds the correction to the same bubble and mispronounced words to the user's
    user speaks before playback ends → request aborted, bubbles removed, back to 2 merged
    "Nghe lại" on a bubble replays the turn's WAV, or a copy of the reply audio fetched on arrival
    (page memory only, gone on reload or language change); the mic is off during a replay, and the
    buttons are locked from speech start until the reply has been played
```

Drill, English only: practising a word or phrase until it is right twice in a row. It opens from the
"Luyện" button beside a mispronounced word, from the word box, or by itself after the reply when the
"Luyện từ sai" switch is on. While it is open, speech goes here instead of `/api/talk`, never to the
LLM or `turns`, and MicVAD accepts shorter speech and a shorter pause.

```text
POST /api/drill/sample {text, language}  → speech_worker.py `describe`, `speak` twice (normal, slow)
                                         → {text, words: [{word, syllables}], audioUrl, slowAudioUrl}
POST /api/drill/check  multipart: audio, text, language → speech_worker.py `drill` (pronunciation.py:
     right sound vs the ones it is confused with, scored after the fixed clip drill_lead_in.wav)
                                         → {matched, words: [{word, sounds: [{expected, heard, puffed, syllable}]}]}
```

`public/sounds.js` turns those sounds into what the learner sees: a Vietnamese-style spelling, what to do
with the mouth, and a mouth position drawn by `public/libs/vocal-tract-viz.js` (MIT, 0.4.1, copied).

The checker is wrong on about 1 right word in 10 (`python measure_drill.py people`), so a drill can
always be skipped. A "th" the model takes for t passes when at least 100 ms of hiss comes before the
vowel (`puffed`); the page then only asks for a softer release.

`speech_worker.py` is one long-lived child of the server (JSON lines over stdin/stdout, one request
at a time). It is restarted by the next request if it dies, and exits when the server does.

External processes the server needs, none started by this repo:

| Dependency | How reached | Notes |
|---|---|---|
| Python with `faster_whisper` | `python` on PATH | models `base`, `small` downloaded by the library on first use |
| Python with `kokoro_onnx`, `soundfile` | `python` on PATH | `kokoro-v1.0.onnx`, `voices-v1.0.bin` relative to the server's cwd; git-ignored |
| Phoneme model | `models/wav2vec2-espeak/model_uint8.onnx` + `vocab.json` (git-ignored) | from Hugging Face `onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX`; the `int8` file does not run on onnxruntime CPU. Missing → feedback off, conversation unaffected |
| OpenAI-compatible LLM server | `localhost:9931` | llama.cpp `llama-server` with Qwen4-35B-A3B, started by hand |
