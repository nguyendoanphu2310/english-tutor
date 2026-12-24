"""Finds mispronounced English words by comparing the sounds in a recording with the expected ones.

A wav2vec2 model writes down the sounds actually heard, as espeak phonemes; espeak gives the expected
phonemes of each word. Only differences a native speaker would not make are reported: accents and
fast speech change sounds too, and a false alarm is worse here than a missed mistake.
"""
import json
import os
import re

import numpy as np
import onnxruntime as ort
import soundfile as sf

MODEL_DIR = "models/wav2vec2-espeak"
SAMPLE_RATE = 16000
FIRST_PHONEME_ID = 4  # below are <pad>, <s>, </s>, <unk>

# Words that are normally reduced in fluent speech, so their sounds prove nothing.
WEAK_WORDS = set(
    "a an the of to and or in on at is are was were am be been it its he she his her him they them "
    "that this these those for from with as but if do does did have has had can will would could "
    "should i you your we us our my me not".split()
)
DIPHTHONGS = {"aɪ", "aʊ", "eɪ", "oʊ", "ɔɪ"}
VOWELS = set("aeiouæɑɐɒɔəɚɛɜɪʊʌᵻ") | DIPHTHONGS
# Sounds treated as the same: accent variants, and voicing that natives lose at the end of a word.
SAME = [{"t", "d", "ɾ", "ʔ"}, {"z", "s"}, {"ʒ", "dʒ", "ʃ"}, {"n", "ŋ"}, {"w", "ʍ"}, {"l", "ɫ"}]
GAP = None  # no sound in that place
GAP_COST = 0.7


def to_sounds(phonemes):
    """Splits espeak phonemes into comparable sounds, dropping stress and length."""
    text = re.sub(r"[ˈˌː\u0303\u0361\u0329ʲ]", "", phonemes).replace("ɡ", "g").replace("ɚ", "əɹ").replace("ɝ", "əɹ")
    return re.findall(r"tʃ|dʒ|aɪ|aʊ|eɪ|oʊ|ɔɪ|[^\W\d_]|ᵻ", text)


def same_sound(a, b):
    return a == b or any(a in group and b in group for group in SAME)


def cost(expected, heard):
    if expected is GAP or heard is GAP:
        return GAP_COST
    if same_sound(expected, heard):
        return 0.0 if expected == heard else 0.2
    both_vowels = expected in VOWELS and heard in VOWELS
    both_consonants = expected not in VOWELS and heard not in VOWELS
    return 0.4 if both_vowels else 0.8 if both_consonants else 1.5


def align(expected, heard):
    """Pairs every expected sound with the one heard in its place, or GAP (edit distance)."""
    table = np.zeros((len(expected) + 1, len(heard) + 1))
    table[:, 0] = np.arange(len(expected) + 1) * GAP_COST
    table[0, :] = np.arange(len(heard) + 1) * GAP_COST
    for i, e in enumerate(expected, 1):
        for j, h in enumerate(heard, 1):
            table[i, j] = min(table[i - 1, j - 1] + cost(e, h), table[i - 1, j] + cost(e, GAP), table[i, j - 1] + cost(GAP, h))
    pairs, i, j = [GAP] * len(expected), len(expected), len(heard)
    while i:
        if j and np.isclose(table[i, j], table[i - 1, j - 1] + cost(expected[i - 1], heard[j - 1])):
            pairs[i - 1] = heard[j - 1]
            i, j = i - 1, j - 1
        elif np.isclose(table[i, j], table[i - 1, j] + cost(expected[i - 1], GAP)):
            i -= 1
        else:
            j -= 1
    return pairs


def is_mistake(sound, heard, position, word_length):
    if sound in VOWELS or sound in "ɹhjɾ":
        return False  # vowels, r, h, y and the flapped t vary too much between accents
    if heard is GAP:
        return position == word_length - 1 and sound not in "tdnl"  # natives often drop these
    if heard in VOWELS:
        return False
    return not same_sound(sound, heard)


class PronunciationChecker:
    def __init__(self, phonemize):
        self.phonemize = phonemize
        self.session = ort.InferenceSession(os.path.join(MODEL_DIR, "model_uint8.onnx"), providers=["CPUExecutionProvider"])
        with open(os.path.join(MODEL_DIR, "vocab.json"), encoding="utf-8") as file:
            self.phoneme_by_id = {index: phoneme for phoneme, index in json.load(file).items()}

    def heard_sounds(self, path):
        samples, sample_rate = sf.read(path, dtype="float32")
        if sample_rate != SAMPLE_RATE:
            raise ValueError(f"expected {SAMPLE_RATE} Hz audio, got {sample_rate}")
        samples = (samples - samples.mean()) / np.sqrt(samples.var() + 1e-7)
        ids = self.session.run(None, {"input_values": samples[None]})[0][0].argmax(-1)
        phonemes = [self.phoneme_by_id[i] for i, previous in zip(ids, [0, *ids]) if i != previous and i >= FIRST_PHONEME_ID]
        return to_sounds("".join(phonemes))

    def check(self, path, text):
        """Returns [{word, expected, heard}] for the words that sounded wrong, in spoken order."""
        words = re.findall(r"[\w'’]+", text)
        expected = [to_sounds(self.phonemize(word, "en-us")) for word in words]
        pairs = align([sound for sounds in expected for sound in sounds], self.heard_sounds(path))
        mistakes, start = [], 0
        for word, sounds in zip(words, expected):
            heard = pairs[start:start + len(sounds)]
            start += len(sounds)
            if word.lower() in WEAK_WORDS:
                continue
            wrong = [(s, h) for i, (s, h) in enumerate(zip(sounds, heard)) if is_mistake(s, h, i, len(sounds))]
            if wrong:
                mistakes.append({"word": word, "expected": wrong[0][0], "heard": wrong[0][1] or ""})
        return mistakes
