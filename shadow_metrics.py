"""Acoustic estimates for isolated readings. No inference from transcripts."""
import numpy as np


def contains_sample(recording, reference):
    """Detect direct or reflected playback in a 16 kHz reading."""
    n, m = len(recording), len(reference)
    if not n or not m:
        return False
    size = 1 << (n + m - 2).bit_length()
    spectrum = np.fft.rfft(recording, size) * np.fft.rfft(reference[::-1], size)
    # GCC-PHAT removes spectral coloration so separate reflections appear
    # as distinct delay peaks instead of being masked by vowel harmonics.
    magnitude = np.abs(spectrum)
    if not magnitude.max():
        return False
    phase = spectrum / np.maximum(magnitude, magnitude.max() * 1e-8)
    power = np.fft.irfft(phase, size)[:n + m - 1] ** 2
    peak = int(power.argmax())
    # Allow 150 ms either side of the strongest path. Count only sparse
    # peaks, since a wide window alone also captures unrelated short speech.
    nearby = power[max(0, peak - 2400):peak + 2401]
    if len(nearby) >= 32 and np.partition(nearby, -32)[-32:].sum() > .15 * power.sum():
        return True
    del magnitude, phase, power, nearby
    dots = np.fft.irfft(spectrum, size)[:n + m - 1]
    del spectrum
    # Normalize each delay by the energy of the overlapping reference.
    energy = np.r_[0., np.cumsum(reference ** 2, dtype=float)]
    ends = np.arange(1, n + m)
    overlap = energy[np.minimum(ends, m)] - energy[np.maximum(ends - n, 0)]
    threshold = .55 ** 2 * np.dot(recording, recording) * np.maximum(overlap, 1e-6)
    return bool(np.any(dots ** 2 > threshold))


def pitch(frame, rate):
    x = frame - frame.mean()
    scores = np.correlate(x, x, mode="full")[len(x)-1:]
    scores /= max(float(scores[0]), 1e-9)
    peaks = np.flatnonzero((scores[1:-1] > scores[:-2]) & (scores[1:-1] >= scores[2:])) + 1
    peaks = peaks[(peaks >= rate / 400) & (peaks <= rate / 75)]
    if len(peaks) and scores[peaks].max() >= .55:
        return rate / int(peaks[np.argmax(scores[peaks])])


def measure(samples, rate, words):
    step = rate // 50
    frames = samples[:len(samples)//step*step].reshape(-1, step)
    energy = np.sqrt(np.mean(frames ** 2, axis=1))
    active = np.flatnonzero(energy > max(.006, energy.max(initial=0) * .08))
    if len(active) < 8:
        return None
    start, end = int(active[0]), int(active[-1]) + 1
    pauses = [round((int(i)+1-start)/50, 2) for i, gap in zip(active, np.diff(active)) if gap > 12]
    pitches = [(int(i), pitch(samples[i*step:(i+2)*step], rate))
               for i in active if end-i <= 25 and i+2 <= len(frames)]
    voiced = [(i, f) for i, f in pitches if f]
    contour = None
    if len(voiced) >= 6 and voiced[-1][0] >= end-6:
        values = [f for _, f in voiced]
        change = 12 * np.log2(np.median(values[-3:]) / np.median(values[:3]))
        contour = "lên" if change > 1.5 else "xuống" if change < -1.5 else "ngang"
    seconds = (end-start)/50
    return dict(seconds=seconds, wpm=round(words*60/seconds), pauses=pauses, contour=contour)
