"""Speech-to-text, text-to-speech and pronunciation checks for server.js, kept alive so models load once.

Protocol: one JSON request per stdin line, one JSON response per stdout line, matched by "id".
Exits when stdin closes, i.e. when the Node server goes away.
"""
import json
import sys
import time

import soundfile as sf
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

from pronunciation import PronunciationChecker

PRELOADED_WHISPER = "base.en"

# stdout carries the protocol only; anything a library prints goes to stderr.
protocol_out = sys.stdout
protocol_out.reconfigure(encoding="utf-8")
sys.stdin.reconfigure(encoding="utf-8")
sys.stdout = sys.stderr


def timed_load(name, load):
    started = time.time()
    model = load()
    print(f"[speech] loaded {name} in {time.time() - started:.1f}s", file=sys.stderr, flush=True)
    return model


whisper_models = {}


def whisper(name):
    if name not in whisper_models:
        whisper_models[name] = timed_load(
            f"whisper {name}", lambda: WhisperModel(name, device="cpu", compute_type="int8")
        )
    return whisper_models[name]


whisper(PRELOADED_WHISPER)
kokoro = timed_load("kokoro", lambda: Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin"))


try:
    pronunciation_checker = timed_load("pronunciation", lambda: PronunciationChecker(kokoro.tokenizer.phonemize))
except Exception as error:  # optional: the conversation works without it
    pronunciation_checker = None
    print(f"[speech] pronunciation feedback is off: {error}", file=sys.stderr, flush=True)


def transcribe(path, model, lang):
    segments, _ = whisper(model).transcribe(path, language=lang)
    return " ".join(s.text for s in segments).strip()


def speak(text, path, voice, lang):
    samples, sample_rate = kokoro.create(text, voice=voice, speed=1.0, lang=lang)
    sf.write(path, samples, sample_rate)


def pronounce(path, text):
    if pronunciation_checker is None:
        raise RuntimeError("pronunciation model not loaded")
    return pronunciation_checker.check(path, text)


COMMANDS = {"transcribe": transcribe, "speak": speak, "pronounce": pronounce}

for line in sys.stdin:
    request = json.loads(line)
    response = {"id": request["id"]}
    try:
        response["result"] = COMMANDS[request["command"]](**request["args"])
    except Exception as error:
        response["error"] = f"{type(error).__name__}: {error}"
    print(json.dumps(response, ensure_ascii=False), file=protocol_out, flush=True)
