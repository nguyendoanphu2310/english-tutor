"""Measures the drill checker (pronunciation.py).

    python measure_drill.py people                        real voices, the result that counts (AC11)
    python measure_drill.py <cache dir> <dev|test|final>  synthetic speech

"people" needs two git-ignored folders: recordings/native (native speakers from Lingua Libre, listed in
list.json: what they say is right by definition) and recordings/drill (the learner, record_voice.py).

Kokoro reads every word and phrase correctly, then with one deliberate mistake typical of Vietnamese
speakers. The margins were tuned on "dev" and "test"; "final" has other words and voices and gives
the reported result. After tuning on "final", add a new set: a result on tuned data proves nothing.
A synthetic voice is no substitute for real recordings: it is clean, and its mistakes are clear-cut.
"""
import collections
import hashlib
import json
import os
import random
import re
import sys
import tempfile

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SAMPLE_RATE = 16000
SILENCE_S = 0.5
SPECIAL_WORD = -1  # word index of a SPECIAL sample, reported apart from the rest
NOISE = 0.0005
MISTAKES_PER_TEXT = 3
NATIVE_DIR = os.path.join("recordings", "native")

TEXTS = {
    "dev": (
        "think very weather ship fish rice light world girl problem live like three this vegetable "
        "sheep fan year job watch bad good house five zoo river shoe cheap road school people mouth",
        ["think about it", "very good idea", "I like fish", "this is my job", "a cheap ship",
         "five years ago", "turn right here", "good weather today", "they live nearby", "I feel better"],
    ),
    "test": (
        "thank voice father shop wash read long word learn paper leave bike throw that visit "
        "seat pan yellow july child cat book mouse drive lazy travel sugar church red street cup teeth",
        ["thanks for your help", "over the river", "I want some rice", "that is right", "wash the dishes",
         "a big village", "she reads books", "nothing is free", "leave me alone", "sit down please"],
    ),
    "final": (
        "thin video finger shut wish rain later chicken teach push foot cook jump giant sleep green black "
        "rule clock month earth than brother save every vote slip rich laugh map look pull dish cash rock",
        ["I think so", "very nice", "both of them", "a full cup", "wait a minute", "she has a cat", "that is cheap",
         "close the window", "I live here", "fish and chips", "a red shirt", "five or six", "the other side",
         "please help me", "we need milk", "a short visit", "look at that", "just a bit", "my left hand", "clean the kitchen"],
    ),
}
# Seen in a learner's recording: sounds swapped or dropped inside "practice", and a pause between
# syllables that must not count as a mistake. (text, description or None, phonemes)
SPECIAL = {
    "dev": [
        ("practice", "swapped", "pɹˈastɪk"), ("practice", "swapped+dropped", "ɹˈastɪk"), ("ask", "swapped", "ˈæks"),
        ("street", "dropped", "stˈiːt"), ("practice", None, "pɹˈæk, tˈɪs"), ("problem", None, "pɹˈɑːb, lˈəm"),
    ],
    "test": [
        ("practice", "swapped", "pɹˈastɪk"), ("practice", "swapped+dropped", "ɹˈastɪk"), ("desk", "swapped", "dˈɛks"),
        ("train", "dropped", "tˈeɪn"), ("practice", None, "pɹˈæk, tˈɪs"), ("window", None, "wˈɪn, dˈoʊ"),
    ],
    "final": [
        ("practice", "swapped", "pɹˈastɪk"), ("practice", "swapped+dropped", "ɹˈastɪk"), ("risk", "swapped", "ɹˈɪks"),
        ("bread", "dropped", "bˈɛd"), ("practice", None, "pɹˈæk, tˈɪs"), ("morning", None, "mˈɔːɹ, nˈɪŋ"),
    ],
}
VOICES = {
    "dev": ["af_heart", "am_michael", "af_bella", "am_adam"],
    "test": ["af_sarah", "am_puck", "bf_emma", "am_fenrir"],
    "final": ["af_nova", "am_liam", "bm_george", "af_jessica"],
}
SUBSTITUTES = {
    "θ": ["t", "s"], "ð": ["d", "z"], "v": ["b", "j"], "ʃ": ["s"], "tʃ": ["ʃ", "t"], "dʒ": ["z"], "f": ["p"],
    "ɹ": ["l"], "l": ["n"], "p": ["b"], "ɪ": ["iː"], "iː": ["ɪ"], "æ": ["ɛ"], "ʊ": ["uː"],
}
DROPPED_AT_END = "k s z t d p v f l θ ʃ tʃ dʒ".split()
VOWEL = r"[ˈˌ]?[aeiouæɑɐɒɔəɚɛɜɪʊʌᵻ]"
SOUND = re.compile(r"tʃ|dʒ|aɪ|aʊ|eɪ|oʊ|ɔɪ|[^\W\d_]ː?")


def mistaken_versions(phonemes):
    """Yields (description, word index, phonemes with one mistake, what follows it)."""
    word_start = 0
    for index, word in enumerate(phonemes.split(" ")):
        sounds = list(SOUND.finditer(word))
        for sound in sounds:
            start, end = word_start + sound.start(), word_start + sound.end()
            for other in SUBSTITUTES.get(sound.group(), []):
                yield f"{sound.group()}→{other}", index, phonemes[:start] + other + phonemes[end:], word[sound.end():]
        if len(sounds) > 2 and sounds[-1].group() in DROPPED_AT_END:
            start = word_start + sounds[-1].start()
            yield f"{sounds[-1].group()}→∅", index, phonemes[:start] + phonemes[word_start + len(word):], phonemes[word_start + len(word):].strip("ˈˌ ")
        word_start += len(word) + 1


def is_typical(mistake, after):
    """False for changes nobody could hear, or that are no typical mistake; after: what follows (for a dropped sound, the next word)."""
    return not (
        (mistake.startswith("p→b") and after == "")
        or (mistake[:3] in ("t→∅", "d→∅") and after and not re.match(VOWEL, after))
        or (mistake.startswith("ɹ→l") and not re.match(VOWEL, after))
        or (mistake.startswith("ɪ→iː") and after.startswith("ɹ"))
    )


def make_samples(kokoro, cache, split):
    """Returns [(path, text, mistake or None, word index)], creating the recordings that are missing."""
    chance = random.Random(split)
    noise = np.random.default_rng(0)
    words, phrases = TEXTS[split]
    samples = []

    def add(voice, text, mistake, word, spoken, tag=""):
        path = os.path.join(cache, f"{split}-{voice}-{text}-{mistake}-{word}{tag}.wav".replace(" ", "_"))
        samples.append((path, text, mistake, word))
        if os.path.exists(path):
            return
        audio, rate = kokoro.create(spoken, voice=voice, speed=0.9, lang="en-us", is_phonemes=True)
        times = np.arange(int(len(audio) * SAMPLE_RATE / rate)) / SAMPLE_RATE
        audio = np.interp(times, np.arange(len(audio)) / rate, audio)
        audio = np.pad(audio, int(SILENCE_S * SAMPLE_RATE))
        sf.write(path, audio + noise.normal(0, NOISE, len(audio)), SAMPLE_RATE)

    for text in words.split() + phrases:
        phonemes = kokoro.tokenizer.phonemize(text, "en-us")
        for voice in VOICES[split]:
            mistakes = list(mistaken_versions(phonemes))
            chosen = chance.sample(mistakes, min(MISTAKES_PER_TEXT, len(mistakes)))
            add(voice, text, None, None, phonemes)
            for mistake, word, spoken, after in chosen:
                if is_typical(mistake, after):
                    add(voice, text, mistake, word, spoken)
    for voice in VOICES[split]:
        for text, mistake, spoken in SPECIAL[split]:
            add(voice, text, mistake, SPECIAL_WORD, spoken, "-special")
    return samples


def report_other_text(samples, drill):
    """How often a right recording passes as another text of the same set."""
    chance = random.Random(0)
    right = [(path, text) for path, text, mistake, word in samples if mistake is None and word != SPECIAL_WORD]
    passed = []
    for path, said in right:
        expected = chance.choice([text for _, text in right if text != said])
        result = drill(path, expected)
        if result["matched"] and all(s["heard"] is None for word in result["words"] for s in word["sounds"]):
            passed.append(f"{said} as {expected}")
    print(f"other text passed as right: {len(passed)}/{len(right)}", passed)


def report(samples, drill):
    """drill(path, text) → result of PronunciationChecker.drill. Prints AC11: false alarms, mistakes caught."""
    counts = collections.Counter()
    by_mistake = collections.defaultdict(collections.Counter)
    false_alarms = collections.Counter()
    special = collections.defaultdict(collections.Counter)
    for path, text, mistake, wrong_word in samples:
        kind = "phrase" if " " in text else "word"
        found = flagged_sounds(drill(path, text))
        if wrong_word == SPECIAL_WORD:
            special[text, mistake or "paused, right"].update(total=1, flagged=int(bool(found)))
            continue
        if mistake is None:
            counts[kind, "right"] += 1
            counts[kind, "false alarm"] += bool(found)
            false_alarms.update(f"{expected}→{heard or '∅'}" for _, expected, heard in found)
            continue
        sound = mistake.split("→")[0].rstrip("ː")
        caught = any(index == wrong_word and expected == sound for index, expected, _ in found)
        counts[kind, "wrong"] += 1
        counts[kind, "caught"] += caught
        counts[kind, "flagged"] += bool(found)
        by_mistake[mistake].update(total=1, caught=int(caught))
    for kind in ("word", "phrase"):
        right, wrong = counts[kind, "right"], counts[kind, "wrong"]
        print(f"{kind}: false alarms {counts[kind, 'false alarm']}/{right} ({counts[kind, 'false alarm'] / right:.1%}), "
              f"exact sound caught {counts[kind, 'caught']}/{wrong} ({counts[kind, 'caught'] / wrong:.1%}), "
              f"any sound flagged {counts[kind, 'flagged']}/{wrong}")
    print("caught by mistake:", ", ".join(f"{m} {c['caught']}/{c['total']}" for m, c in sorted(by_mistake.items())))
    print("special, flagged:", ", ".join(f"{' '.join(k)} {c['flagged']}/{c['total']}" for k, c in special.items()))
    print("false alarms:", dict(false_alarms.most_common()))


def flagged_sounds(result):
    """[(word index, expected, heard)]; one entry with no sound when something else was heard."""
    if not result["matched"]:
        return [(None, "not matched", "")]
    return [
        (index, sound["expected"], sound["heard"])
        for index, word in enumerate(result["words"]) for sound in word["sounds"] if sound["heard"] is not None
    ]


def report_people(drill):
    from faster_whisper.audio import decode_audio
    from record_voice import READINGS, TEXTS as LEARNER_TEXTS, recording_path

    with open(os.path.join(NATIVE_DIR, "list.json"), encoding="utf-8") as file:
        natives = [recording for recording in json.load(file) if recording["native"]]
    alarms = collections.defaultdict(list)
    total = 0
    with tempfile.TemporaryDirectory() as folder:
        for recording in natives:
            word, speaker = recording["word"], recording["speaker"]
            path = os.path.join(NATIVE_DIR, f"{word}-{hashlib.md5(speaker.encode()).hexdigest()[:8]}.wav")
            compound = re.search(r"-([a-z]\w*)?$", speaker)  # "eighty-three" is listed under "three"
            if compound or not os.path.exists(path):
                continue
            audio = np.pad(decode_audio(path), int(0.3 * SAMPLE_RATE))
            copy = os.path.join(folder, "copy.wav")
            sf.write(copy, audio / max(np.abs(audio).max(), 1e-6) * 0.9, SAMPLE_RATE)
            total += 1
            found = flagged_sounds(drill(copy, word))
            if found:
                alarms[speaker].append((word, found))
    count = sum(map(len, alarms.values()))
    print(f"native speakers, false alarms {count}/{total} ({count / total:.0%}), by {len(alarms)} speaker(s)")
    for found in alarms.values():
        print("   ", found)

    for reading in READINGS:
        flagged, exact = [], 0
        for index, (text, _, sound, heard, word) in enumerate(LEARNER_TEXTS):
            found = flagged_sounds(drill(recording_path(index, reading), text))
            exact += any((i, expected) == (word, sound) for i, expected, _ in found)
            if found:
                flagged.append((text, found))
        print(f"learner, trying to be {reading}: flagged {len(flagged)}/{len(LEARNER_TEXTS)}, exact sound {exact}")
        print("   ", flagged)


if __name__ == "__main__":
    from pronunciation import PronunciationChecker

    sys.stdout.reconfigure(encoding="utf-8")
    voice_model = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
    checker = PronunciationChecker(voice_model.tokenizer.phonemize)
    if sys.argv[1:] == ["people"]:
        report_people(checker.drill)
        sys.exit()
    cache_dir, split_name = sys.argv[1:]
    recordings = make_samples(voice_model, cache_dir, split_name)
    report(recordings, checker.drill)
    report_other_text(recordings, checker.drill)
