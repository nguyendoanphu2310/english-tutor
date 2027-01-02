"""Finds mispronounced English words by comparing the sounds in a recording with the expected ones.

A wav2vec2 model writes down the sounds actually heard, as espeak phonemes; espeak gives the expected
phonemes of each word. Only differences a native speaker would not make are reported: accents and
fast speech change sounds too, and a false alarm is worse here than a missed mistake.
"""
import itertools
import json
import os
import re

import numpy as np
import onnxruntime as ort
import soundfile as sf

MODEL_DIR = "models/wav2vec2-espeak"
SAMPLE_RATE = 16000
LEAD_IN_PATH = "drill_lead_in.wav"
BLANK_ID = 0  # <pad>, written between sounds
FRAME_SAMPLES = 320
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

# Drills: the words are known, so ask which fits the recording better, the right sound or the ones
# it is usually confused with. Both tables are for Vietnamese speakers of English.
# About 1 right word in 10 is still reported (docs/tasks/2026122502), so a drill must be skippable.
CONFUSED_WITH = {
    "θ": "t s", "ð": "d z", "v": "b w j", "ʃ": "s", "tʃ": "ʃ t", "dʒ": "z ʒ", "f": "p", "ɹ": "l z", "l": "n",
    "p": "b", "ɪ": "i", "i": "ɪ", "æ": "ɛ", "ʊ": "u",
}
# Other ways a native speaker says the sound; never a mistake.
ALSO_RIGHT = {
    "t": "ɾ ʔ", "d": "ɾ", "ɾ": "t d", "z": "s", "l": "ɫ", "ɹ": "r", "w": "ʍ", "ə": "ʌ ɐ ɪ ᵻ ɛ", "ɐ": "ə ʌ", "ᵻ": "ɪ ə",
    "f": "v", "s": "z", "θ": "ð", "ʃ": "ʒ", "tʃ": "dʒ", "k": "g",  # often heard as voiced, never a learner's mistake
    "ʌ": "ɐ ə", "ɑ": "ɒ ɔ a", "ɔ": "ɑ ɒ o", "ɜ": "ə əɹ ɜɹ", "æ": "a", "oʊ": "o ou əʊ", "eɪ": "e ei", "aɪ": "ai", "aʊ": "au",
}
DROPPED_AT_END = set("k s z t d p v f l θ ʃ tʃ dʒ".split())
CONSONANTS = "p b t d k g f v θ ð s z ʃ ʒ tʃ dʒ m n ŋ l ɹ w j h".split()
ONSET_CLUSTERS = set(
    "pl pɹ pj bl bɹ bj tɹ tw dɹ dw kl kɹ kw kj gl gɹ fl fɹ fj vj θɹ ʃɹ mj hj "
    "sp st sk sm sn sl sw spl spɹ stɹ skɹ skw".split()
)
# How much better (log-likelihood) a wrong sound must fit: one from the tables above, or any other.
# Set on the "dev" and "test" recordings of measure_drill.py, never on "final".
MAX_MISFIT = 5.2  # per sound, against the best the model can write down; above it, other words were said
CUT_FRAMES = 3  # kept around a word cut out of a phrase
CUT_SILENCE_SAMPLES = 8000
MIN_SAMPLES = 3200
SILENCE_LEVEL = 0.002
# A "th" released with a puff of air is heard as t, from native speakers too. The hiss before it tells
# them apart: about 20 ms when the learner says "tink", 110 ms and more when trying "think".
MIN_HISS_MS = 100
HISS_STEP = 160  # samples, 10 ms
HISSING = "s z ʃ ʒ tʃ dʒ f v θ ð".split()
LIKELY_MARGIN = 0.0
DROPPED_MARGIN = 2.0  # a last sound left out
OTHER_MARGIN = 6.5
PAIR_MARGINS = {
    ("θ", "t"): 1.6, ("θ", "s"): 0.3, ("ð", "d"): 1.2, ("ð", "z"): -1.0, ("v", "b"): -1.0, ("l", "n"): -1.0,
    ("ʃ", "s"): 1.9, ("tʃ", "ʃ"): 3.4, ("tʃ", "t"): 2.6, ("p", "b"): 0.7, ("d", ""): 0.0, ("l", ""): 1.2,
    ("ɪ", "i"): 1.95, ("i", "ɪ"): -1.5, ("æ", "ɛ"): 2.3, ("ʊ", "u"): 1.9,
}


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


def natural(sound, heard, previous, following):
    """Differences that come from the neighbouring sounds, in native speech too."""
    if previous == "s" and (sound, heard) in {("p", "b"), ("t", "d"), ("k", "g")}:
        return True  # "speak": no puff of air after s, so p sounds like b
    before_r = following is not None and following[0] in "ɹə"
    return before_r and {sound, heard} == {"i", "ɪ"}  # "here", "experience" are said with either


def is_mistake(sound, heard, position, word_length):
    if sound in VOWELS or sound in "ɹhjɾ":
        return False  # vowels, r, h, y and the flapped t vary too much between accents
    if heard is GAP:
        return position == word_length - 1 and sound not in "tdnl"  # natives often drop these
    if heard not in CONSONANTS:
        return False  # a vowel, or a sound English does not have: nothing useful to say about it
    return not same_sound(sound, heard)


def sound_variants(phonemes):
    """The ways to cut a word into sounds: the model writes "ɑːɹ" or "əl" as one symbol or as two."""
    sounds = to_sounds(phonemes)
    joined = []
    for i, sound in enumerate(sounds):
        after_vowel = joined and joined[-1] in VOWELS
        before_vowel = i + 1 < len(sounds) and sounds[i + 1] in VOWELS
        if after_vowel and not before_vowel and (sound == "ɹ" or (sound == "l" and joined[-1] == "ə")):
            joined[-1] += sound
        else:
            joined.append(sound)
    return [sounds] if joined == sounds else [sounds, joined]


def syllables(phonemes):
    """Splits a word for showing how to say it: [{sounds, stressed}].

    Consonants between two vowels go to the second syllable as far as a word could start with them.
    """
    sounds = to_sounds(phonemes)
    stressed_sound = len(to_sounds(phonemes.split("ˈ")[0])) if "ˈ" in phonemes else 0
    starts = []  # first sound of every syllable
    last_vowel = None
    for i, sound in enumerate(sounds):
        if sound not in VOWELS:
            continue
        glides_to_r = last_vowel == i - 1 and sound == "ə" and sounds[i - 1] in "iɪʊ" and sounds[i + 1:i + 2] == ["ɹ"]
        if last_vowel is None:
            starts.append(0)
        elif not glides_to_r:  # "here" is one syllable
            start = i
            while start - 1 > last_vowel and can_start_word(sounds[start - 1:i]):
                start -= 1
            starts.append(start)
        last_vowel = i
    starts = starts or [0]
    parts = [(start, end) for start, end in zip(starts, [*starts[1:], len(sounds)])]
    return [{"sounds": sounds[start:end], "stressed": start <= stressed_sound < end} for start, end in parts]


def can_start_word(consonants):
    return len(consonants) == 1 and consonants[0] != "ŋ" or "".join(consonants) in ONSET_CLUSTERS


def right_sounds(sound):
    names = [sound, *ALSO_RIGHT.get(sound, "").split()]
    if len(to_sounds(sound)) > 1 and sound.endswith("ɹ"):
        names.append(sound[:-1])  # British speakers drop this r
    return names


def wrong_sounds(word_sounds, following):
    """Every mistake to look for in a word: [(position, heard sound or "", margin it needs)]."""
    found = []
    for i, sound in enumerate(word_sounds):
        ends_word = i == len(word_sounds) - 1
        unreleased_p = sound == "p" and ends_word  # p and b sound alike there
        likely = [] if unreleased_p else CONFUSED_WITH.get(sound, "").split()
        previous = word_sounds[i - 1] if i else None
        next_sound = following if ends_word else word_sounds[i + 1]
        likely = [other for other in likely if not natural(sound, other, previous, next_sound)]
        found += [(i, other, PAIR_MARGINS.get((sound, other), LIKELY_MARGIN)) for other in likely]
        if sound not in CONSONANTS:
            continue
        same = {*likely, *right_sounds(sound), *("b" if unreleased_p else "")}
        found += [
            (i, other, OTHER_MARGIN) for other in CONSONANTS
            if other not in same and not natural(sound, other, previous, next_sound)
        ]
        blends_in = sound in "td" and next_sound is not None and next_sound not in VOWELS
        if not blends_in and len(word_sounds) > 1:
            dropped_often = ends_word and sound in DROPPED_AT_END
            found.append((i, "", PAIR_MARGINS.get((sound, ""), DROPPED_MARGIN) if dropped_often else OTHER_MARGIN))
    return found


def sound_spans(target, blank):
    """First and last frame of every sound, by the best alignment of the target with the recording."""
    size = len(target)
    states = np.full((len(blank), 2 * size + 1), -np.inf)  # blank, sound 0, blank, sound 1, ...
    emit = np.empty_like(states)
    emit[:, 0::2] = blank[:, None]
    emit[:, 1::2] = np.stack([scores for _, scores in target], axis=1)
    came_from = np.zeros(states.shape, dtype=int)
    states[0, :2] = emit[0, :2]
    for t in range(1, len(blank)):
        stay = states[t - 1]
        step = np.concatenate([[-np.inf], stay[:-1]])
        skip = np.concatenate([[-np.inf] * 2, stay[:-2]])
        skip[0::2] = -np.inf  # only a blank may be skipped
        options = np.stack([stay, step, skip])
        came_from[t] = options.argmax(0)
        states[t] = options.max(0) + emit[t]
    state = 2 * size if states[-1, -1] > states[-1, -2] else 2 * size - 1
    spans = {}
    for t in range(len(blank) - 1, -1, -1):
        if state % 2:
            sound = state // 2
            spans[sound] = (t, spans.get(sound, (t, t))[1])
        state -= came_from[t][state]
    return spans


def ctc_scores(candidates, blank):
    """Log-likelihood of each candidate: a list of (name, log-probability per frame), one per sound."""
    size = max(len(candidate) for candidate in candidates)
    emit = np.full((len(blank), len(candidates), size), -np.inf)
    direct = np.ones((len(candidates), size), dtype=bool)  # a repeated sound needs a blank in between
    for c, candidate in enumerate(candidates):
        for i, (name, scores) in enumerate(candidate):
            emit[:, c, i] = scores
            direct[c, i] = i > 0 and candidate[i - 1][0] != name
    in_sound = np.full((len(candidates), size), -np.inf)
    in_blank = np.full((len(candidates), size + 1), -np.inf)
    in_blank[:, 0] = 0.0
    for t in range(len(blank)):
        previous = np.pad(in_sound, ((0, 0), (1, 0)), constant_values=-np.inf)
        entering = np.logaddexp(in_blank[:, :-1], np.where(direct, previous[:, :-1], -np.inf))
        in_sound = np.logaddexp(in_sound, entering) + emit[t]
        in_blank = np.logaddexp(in_blank, previous) + blank[t]
    return [np.logaddexp(in_blank[c, len(k)], in_sound[c, len(k) - 1]) for c, k in enumerate(candidates)]


def split_at_pauses(samples, longest=30 * SAMPLE_RATE, window=SAMPLE_RATE // 5):
    """Pieces the model can take at once, cut at the quietest moment of the second half."""
    pieces = []
    while len(samples) > longest:
        energy = np.convolve(samples[longest // 2:longest] ** 2, np.ones(window), "valid")
        cut = longest // 2 + int(energy.argmin()) + window // 2
        pieces.append(samples[:cut])
        samples = samples[cut:]
    return [*pieces, samples]


def loudness(samples):
    voiced = samples[np.abs(samples) > SILENCE_LEVEL]
    return float(np.sqrt((voiced ** 2).mean())) if len(voiced) else SILENCE_LEVEL


def band_levels(samples, low, high):
    """Loudness in dB between two frequencies, every 10 ms."""
    size = 512
    starts = range(0, len(samples) - size, HISS_STEP)
    spectrum = np.abs(np.fft.rfft(np.stack([samples[i:i + size] for i in starts]) * np.hanning(size), axis=1)) ** 2
    frequencies = np.fft.rfftfreq(size, 1 / SAMPLE_RATE)
    return 10 * np.log10(spectrum[:, (frequencies >= low) & (frequencies < high)].sum(axis=1) + 1e-9)


def hiss_ms(samples, vowel_near):
    """How long air hisses right before the vowel that starts near a sample index."""
    before = min(vowel_near, SAMPLE_RATE * 6 // 10)
    part = samples[vowel_near - before:vowel_near + SAMPLE_RATE * 2 // 10]
    if len(part) < SAMPLE_RATE // 5:
        return 0
    hiss, voice = band_levels(part, 3000, 8000), band_levels(part, 100, 1000)
    # Only from the vowel on: the word before may be louder.
    searched_from = min(before // HISS_STEP, len(voice) - 1)
    vowel = searched_from + int(voice[searched_from:].argmax())
    loud = voice > voice[vowel] - 12
    while vowel > 0 and loud[vowel - 1]:
        vowel -= 1
    if vowel == 0:
        return 0
    background = max(np.percentile(hiss[:vowel], 10), hiss.max() - 85)
    start = vowel
    while start > 0 and hiss[start - 1] > background + 8 and not loud[start - 1]:
        start -= 1
    return (vowel - start) * HISS_STEP * 1000 // SAMPLE_RATE


class PronunciationChecker:
    def __init__(self, phonemize):
        self.phonemize = phonemize
        self.session = ort.InferenceSession(os.path.join(MODEL_DIR, "model_uint8.onnx"), providers=["CPUExecutionProvider"])
        with open(os.path.join(MODEL_DIR, "vocab.json"), encoding="utf-8") as file:
            self.phoneme_by_id = {index: phoneme for phoneme, index in json.load(file).items()}
        self.ids_by_sound = {}
        for index, phoneme in self.phoneme_by_id.items():
            if index >= FIRST_PHONEME_ID:
                self.ids_by_sound.setdefault("".join(to_sounds(phoneme)), []).append(index)
        # "Now say this word for me." The model hears a lone word better after a whole sentence. One
        # fixed clip, because Kokoro never says a text twice the same way and the results would vary.
        lead_in = self.load(LEAD_IN_PATH)
        self.lead_in = lead_in[:len(lead_in) // FRAME_SAMPLES * FRAME_SAMPLES]

    def load(self, path):
        samples, sample_rate = sf.read(path, dtype="float32")
        if sample_rate != SAMPLE_RATE:
            raise ValueError(f"expected {SAMPLE_RATE} Hz audio, got {sample_rate}")
        return samples

    def describe(self, text):
        """How to say every word: [{word, syllables: [{sounds, stressed}]}]."""
        return [
            {"word": word, "syllables": syllables(self.phonemize(word, "en-us"))} for word in re.findall(r"[\w'’]+", text)
        ]

    def frame_scores(self, samples):
        """Score of every phoneme id in every 20 ms frame."""
        samples = (samples - samples.mean()) / np.sqrt(samples.var() + 1e-7)
        return self.session.run(None, {"input_values": samples[None]})[0][0]

    def heard_sounds(self, path):
        pieces = split_at_pauses(self.load(path))
        ids = np.concatenate([self.frame_scores(piece).argmax(-1) for piece in pieces])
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
            wrong = [
                (s, h) for i, (s, h) in enumerate(zip(sounds, heard))
                if is_mistake(s, h, i, len(sounds)) and not natural(s, h, sounds[i - 1] if i else None, None)
            ]
            if wrong:
                mistakes.append({"word": word, "expected": wrong[0][0], "heard": wrong[0][1] or ""})
        return mistakes

    def fit(self, log_probs, names):
        ids = [index for name in names for index in self.ids_by_sound.get(name, [])]
        return np.logaddexp.reduce(log_probs[:, ids], axis=1)

    def log_probs(self, samples):
        """Log-probabilities per frame of the samples, scored right after the lead-in sentence."""
        level = loudness(samples) / loudness(self.lead_in)
        scores = self.frame_scores(np.concatenate([self.lead_in * level, samples]))[len(self.lead_in) // FRAME_SAMPLES:]
        return scores - np.logaddexp.reduce(scores, axis=1, keepdims=True)

    def target(self, log_probs, sounds):
        return [(sound, self.fit(log_probs, right_sounds(sound))) for sound in sounds]

    def margins(self, log_probs, sounds, alternatives):
        """How much better each alternative (position, heard sound) fits than the right sounds."""
        target = self.target(log_probs, sounds)
        candidates = [target]
        for i, other in alternatives:
            replacement = [(other, self.fit(log_probs, [other]))] if other else []
            candidates.append(target[:i] + replacement + target[i + 1:])
        right, *wrong = ctc_scores(candidates, log_probs[:, BLANK_ID])
        return np.array(wrong) - right

    def drill(self, path, text):
        """Checks a recording of a known text: {matched, words: [{word, sounds: [{expected, heard, puffed, syllable}]}]}.

        heard is null when right, "" when missing; puffed: right, but released with a puff of
        air; syllable is the index in describe(). matched is false when something else was said;
        the sounds then mean nothing.
        """
        words = re.findall(r"[\w'’]+", text)
        if not words:
            raise ValueError("no words to practise")
        samples = self.load(path)
        if len(samples) < MIN_SAMPLES:
            raise ValueError("recording is too short")
        log_probs = self.log_probs(samples)
        versions = list(itertools.product(*(sound_variants(self.phonemize(word, "en-us")) for word in words)))
        scores = ctc_scores([self.target(log_probs, sum(v, [])) for v in versions], log_probs[:, BLANK_ID])
        version = versions[int(np.argmax(scores))]
        sounds = sum(version, [])
        misfit = (log_probs.max(axis=1).sum() - max(scores)) / len(sounds)
        if not misfit <= MAX_MISFIT:  # also when the text cannot fit into the recording at all
            return {"matched": False, "words": []}
        spans = sound_spans(self.target(log_probs, sounds), log_probs[:, BLANK_ID])

        result, start = [], 0
        for w, (word, part) in enumerate(zip(words, version)):
            following = sounds[start + len(part)] if start + len(part) < len(sounds) else None
            alternatives = wrong_sounds(part, following)
            margins = self.margins(log_probs, sounds, [(start + i, other) for i, other, _ in alternatives])
            if len(words) > 1:
                # Inside a phrase the model writes what it expects from the context ("five years ago"
                # for "pive years ago"); alone, a short word lacks context. So use both.
                first, last = spans[start][0], spans[start + len(part) - 1][1]
                cut = samples[max(0, (first - CUT_FRAMES) * FRAME_SAMPLES):(last + CUT_FRAMES) * FRAME_SAMPLES]
                alone = self.log_probs(np.pad(cut, CUT_SILENCE_SAMPLES))
                margins = (margins + self.margins(alone, part, [(i, other) for i, other, _ in alternatives])) / 2
            worst = {}  # position -> (excess over the needed margin, heard sound)
            like_t = set()  # positions of a "th" that fits t too well
            for (i, other, needed), margin in zip(alternatives, margins):
                if (part[i], other) == ("θ", "t") and margin > needed:
                    like_t.add(i)
                if margin - needed > worst.get(i, (0.0,))[0]:
                    worst[i] = (margin - needed, other)
            # Not a t: the air was hissing, only the end was too strong. Right after another hissing
            # sound ("this thing") the two cannot be told apart, so the model decides.
            puffed = {
                i for i in like_t if worst[i][1] in ("t", "s") and i + 1 < len(part)
                and (start + i == 0 or sounds[start + i - 1] not in HISSING)
                and hiss_ms(samples, spans[start + i + 1][0] * FRAME_SAMPLES) >= MIN_HISS_MS
            }
            syllable_of = [
                index for index, syllable in enumerate(syllables(self.phonemize(word, "en-us"))) for _ in syllable["sounds"]
            ]
            result.append({"word": word, "sounds": [
                {
                    "expected": sound,
                    "heard": worst[i][1] if i in worst and i not in puffed else None,
                    "puffed": i in puffed,
                    # a part may join two sounds of the word into one
                    "syllable": syllable_of[len(to_sounds("".join(part[:i])))],
                }
                for i, sound in enumerate(part)
            ]})
            start += len(part)
        return {"matched": True, "words": result}
