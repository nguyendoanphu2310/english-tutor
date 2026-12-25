"""Compares speech recognition models and prompts on a Vietnamese speaker's English.

    python measure_recognition.py <cache dir> [model ...]

Words wrong are counted against what the speaker meant to say, in four sets:
  learner    recordings/drill, read as well as possible (record_voice.py), and recordings/talk/<name>.wav
             with what was meant in <name>.txt (server.js saves the WAVs when SAVE_RECORDINGS=1)
  accent     sentences by a synthetic voice, with typical mistakes in the sounds
  grammar    sentences by a synthetic voice, with grammar mistakes the transcript must keep
  native     recordings/native, one word each: a prompt must not put its own words in
"""
import collections
import glob
import hashlib
import json
import os
import random
import re
import sys
import time

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
from kokoro_onnx import Kokoro

from measure_drill import is_typical, mistaken_versions
from record_voice import TEXTS, recording_path
from recognition_prompt import HINTS, recognition_prompt

SAMPLE_RATE = 16000
MODELS = ["base.en", "small", "Systran/faster-distil-whisper-medium.en", "deepdml/faster-whisper-large-v3-turbo-ct2"]
VOICES = ["af_heart", "am_michael", "bf_emma"]
MISTAKES_PER_SENTENCE = 4
OPENING = "Hi! What would you like to talk about today?"
# (what the tutor said before, what the learner says)
ACCENT = [
    ("What does your sister do in the evening?", "She usually watches three movies with her brother."),
    ("Where do you live?", "I live in a small house near the river."),
    ("What did you do last weekend?", "I went fishing with my father and we caught five fish."),
    ("What is your job?", "I work as a software engineer for a big company."),
    ("Do you like cooking?", "Yes, I cook rice and vegetables every day."),
    ("How was your trip?", "The weather was very bad but the people were friendly."),
    ("What do you want to improve?", "I think my pronunciation is the biggest problem."),
    ("Tell me about your family.", "I have two children and they go to school by bus."),
    ("What are you doing tomorrow?", "I will visit my friend because it is his birthday."),
    ("Can you describe your city?", "There are many old buildings and beautiful bridges."),
    ("Why do you study English?", "I need English to find a better job in another country."),
    (OPENING, "I would like to practice for a job interview."),
]
GRAMMAR = [
    ("What did you do yesterday?", "Yesterday I go to the market with my mother."),
    ("Tell me about your brother.", "He have two car and one house."),
    ("What does she like?", "She like listen to music very much."),
    ("How long have you lived here?", "I live here since three year."),
    ("Did you enjoy the film?", "I am very boring because the film is long."),
]


def words(text):
    return re.findall(r"[a-z0-9']+", text.lower().replace("’", "'"))


NUMBERS = {"2": "two", "3": "three", "5": "five"}


def errors(meant, heard):
    """Word substitutions, insertions and deletions between two texts."""
    a, b = ([NUMBERS.get(word, word) for word in words(text)] for text in (meant, heard))
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        previous, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            previous, row[j] = row[j], min(previous + (x != y), row[j] + 1, row[j - 1] + 1)
    return row[-1]


def synthesize(kokoro, cache, name, phonemes, voice):
    path = os.path.join(cache, f"stt-{name}-{voice}.wav")
    if not os.path.exists(path):
        audio, rate = kokoro.create(phonemes, voice=voice, speed=0.9, lang="en-us", is_phonemes=True)
        times = np.arange(int(len(audio) * SAMPLE_RATE / rate)) / SAMPLE_RATE
        sf.write(path, np.pad(np.interp(times, np.arange(len(audio)) / rate, audio), 4800), SAMPLE_RATE)
    return path


def with_mistakes(phonemes, chance):
    for _ in range(MISTAKES_PER_SENTENCE):
        choices = [spoken for mistake, _, spoken, after in mistaken_versions(phonemes) if is_typical(mistake, after)]
        phonemes = chance.choice(choices)
    return phonemes


def make_sets(cache):
    """{set: [(path, what was meant, what the tutor said before)]}"""
    kokoro = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
    chance = random.Random(1)
    sets = collections.defaultdict(list)
    for index, (text, *_) in enumerate(TEXTS):
        sets["learner"].append((recording_path(index, "right"), text, OPENING))
    for path in sorted(glob.glob("recordings/talk/*.wav")):
        meant = path[:-4] + ".txt"
        if os.path.exists(meant):
            with open(meant, encoding="utf-8") as file:
                sets["learner"].append((path, file.read(), OPENING))
    for kind, sentences in (("accent", ACCENT), ("grammar", GRAMMAR)):
        for i, (before, text) in enumerate(sentences):
            for voice in VOICES:
                phonemes = kokoro.tokenizer.phonemize(text, "en-us")
                spoken = with_mistakes(phonemes, chance) if kind == "accent" else phonemes
                sets[kind].append((synthesize(kokoro, cache, f"{kind}{i}", spoken, voice), text, before))
    with open("recordings/native/list.json", encoding="utf-8") as file:
        for recording in json.load(file):
            name = f"{recording['word']}-{hashlib.md5(recording['speaker'].encode()).hexdigest()[:8]}.wav"
            path = os.path.join("recordings/native", name)
            if recording["native"] and os.path.exists(path):
                sets["native"].append((path, recording["word"], OPENING))
    return sets


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    cache, *models = sys.argv[1:]
    sets = make_sets(cache)
    audio = {path: decode_audio(path) for samples in sets.values() for path, *_ in samples}
    prompts = {
        "no prompt": lambda before: None,
        "last reply": lambda before: recognition_prompt(before, hints=()),
        "last reply + hints": recognition_prompt,
    }
    for name in models or MODELS:
        model = WhisperModel(name, device="cpu", compute_type="int8")
        for label, prompt in prompts.items():
            print(f"== {name}, {label}")
            for kind, samples in sets.items():
                wrong = total = inserted = 0
                started, misses = time.time(), []
                for path, meant, before in samples:
                    segments, _ = model.transcribe(audio[path], language="en", initial_prompt=prompt(before))
                    heard = " ".join(segment.text.strip() for segment in segments)
                    count = errors(meant, heard)
                    wrong += count
                    total += len(words(meant))
                    inserted += any(h.lower() in heard.lower() and h.lower() not in meant.lower() for h in HINTS)
                    if count and kind in ("learner", "grammar"):
                        misses.append(f"{meant} → {heard}")
                print(f"  {kind}: {wrong}/{total} words wrong, hint put in {inserted}×, {(time.time() - started) / len(samples):.1f} s each")
                if misses:
                    print("     ", " | ".join(misses[:24]), flush=True)


if __name__ == "__main__":
    main()
