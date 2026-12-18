# SYSTEM_MAP — how a request travels

> **Answers:** how does one spoken turn travel, end to end?
> **Written by:** `bootstrap-project`, then any stage that verifies a change to the path.
> **Written when:** a PR that changes a step, a process boundary, a port or a model merges.
> **Routed from:** `.ai/CONTEXT.md` § 2.

Verified by reading the code at `main` `8d540c6`, 2026-12-18. Every step is KNOWN unless marked.

```text
Browser (public/index.html)
 1  MicVAD (vad-web + onnxruntime-web, Silero model from /libs) detects end of speech
 2  samples → 16-bit PCM WAV Blob, built in-page; VAD paused
 3  POST /api/talk  multipart field "audio"
        │
Node (server.js, Express 5, :3000 on 0.0.0.0)
 4  multer writes the file to uploads/
 5  STT: execFile("python", -c <faster_whisper WhisperModel("base.en", cpu, int8)>)  → text
    file deleted; empty text → JSON error in Vietnamese
 6  push {user, text} onto the shared chatHistory
 7  LLM: POST http://localhost:9931/v1/chat/completions
        messages = chatHistory.slice(-10), temperature 0.7,
        response_format json_object, chat_template_kwargs.enable_thinking=false
    expects content = {"reply", "correction"}; unparseable → reply = raw text
 8  TTS: execFile("python", -c <kokoro_onnx Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin"),
        voice af_heart, lang en-us>) → public/reply_<ms>.wav   (deleted after 60 s)
 9  respond {userText, reply, correction, audioUrl}
        │
Browser
10  shows text and correction, plays audioUrl, resumes VAD
```

External processes the server needs, none started by this repo:

| Dependency | How reached | Notes |
|---|---|---|
| Python with `faster_whisper` | `python` on PATH | model `base.en` downloaded by the library on first use (INFERRED) |
| Python with `kokoro_onnx`, `soundfile` | `python` on PATH | `kokoro-v1.0.onnx`, `voices-v1.0.bin` relative to the server's cwd; git-ignored |
| OpenAI-compatible LLM server | `localhost:9931` | which server/model: unknown (`CONTEXT.md` § 3) |
