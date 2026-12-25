"""Speech-to-text, text-to-speech and pronunciation checks for server.js, kept alive so models load once.

Protocol: one JSON request per stdin line, one JSON response per stdout line, matched by "id".
Exits when stdin closes, i.e. when the Node server goes away.
"""
import json
import sys
import time

import soundfile as sf
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
from kokoro_onnx import Kokoro

from pronunciation import PronunciationChecker
from recognition_prompt import HINTS, recognition_prompt

PRELOADED_WHISPER = "small"
LANGUAGE_DETECTOR = "base"  # multilingual, and fast enough to run on every turn
# Accented speech can look like the speaker's mother tongue, so switching needs near certainty.
HELP_LANGUAGE_MIN_PROBABILITY = 0.9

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
whisper(LANGUAGE_DETECTOR)
kokoro = timed_load("kokoro", lambda: Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin"))


try:
    pronunciation_checker = timed_load("pronunciation", lambda: PronunciationChecker(kokoro.tokenizer.phonemize))
except Exception as error:  # optional: the conversation works without it
    pronunciation_checker = None
    print(f"[speech] pronunciation feedback is off: {error}", file=sys.stderr, flush=True)


def transcribe(path, model, lang, help_model, help_lang, last_reply=None):
    """Transcribes in the practice language, or in help_lang when the speaker clearly switched to it."""
    prompt = recognition_prompt(last_reply, HINTS if lang == "en" else ())
    audio = decode_audio(path)
    _, _, probabilities = whisper(LANGUAGE_DETECTOR).detect_language(audio)
    if dict(probabilities)[help_lang] >= HELP_LANGUAGE_MIN_PROBABILITY:
        model, lang, prompt = help_model, help_lang, None
    segments, _ = whisper(model).transcribe(audio, language=lang, initial_prompt=prompt)
    return {"text": " ".join(s.text.strip() for s in segments).strip(), "lang": lang}


def speak(text, path, voice, lang, speed=1.0):
    samples, sample_rate = kokoro.create(text, voice=voice, speed=speed, lang=lang)
    sf.write(path, samples, sample_rate)


def pronunciation():
    if pronunciation_checker is None:
        raise RuntimeError("pronunciation model not loaded")
    return pronunciation_checker


def pronounce(path, text):
    return pronunciation().check(path, text)


def drill(path, text):
    return pronunciation().drill(path, text)


def describe(text):
    """How to say the words, or None when no drill is possible."""
    return pronunciation_checker and pronunciation_checker.describe(text)


COMMANDS = {"transcribe": transcribe, "speak": speak, "pronounce": pronounce, "drill": drill, "describe": describe}

for line in sys.stdin:
    request = json.loads(line)
    response = {"id": request["id"]}
    try:
        response["result"] = COMMANDS[request["command"]](**request["args"])
    except Exception as error:
        response["error"] = f"{type(error).__name__}: {error}"
    print(json.dumps(response, ensure_ascii=False), file=protocol_out, flush=True)
