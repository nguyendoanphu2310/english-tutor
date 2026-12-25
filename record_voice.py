"""Local page for recording the learner's own voice, to measure the drill checker on real speech.

Run: python record_voice.py, then open http://localhost:3200. Every text is read twice: as well as
possible, and with one mistake on purpose. Recordings go to recordings/drill/ (git-ignored) and never
leave this machine; the server only listens on it.
"""
import http.server
import json
import os
import re
import tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

HOST, PORT = "127.0.0.1", 3200
RECORDINGS_DIR = os.path.join("recordings", "drill")
MAX_BYTES = 1_000_000  # 30 s of 16 kHz, 16-bit audio
READINGS = ("right", "wrong")

# (text, how to misread it, the sound that changes, what it becomes, word index)
TEXTS = [
    ("think", "tink", "θ", "t", 0),
    ("three", "tree", "θ", "t", 0),
    ("this", "dis", "ð", "d", 0),
    ("very", "bery", "v", "b", 0),
    ("fish", "fis", "ʃ", "s", 0),
    ("fan", "pan", "f", "p", 0),
    ("ship", "sheep (kéo dài âm i)", "ɪ", "i", 0),
    ("rice", "lice", "ɹ", "l", 0),
    ("light", "lai (bỏ âm t cuối)", "t", "", 0),
    ("house", "hau (bỏ âm s cuối)", "s", "", 0),
    ("watch", "wot (âm t thay cho ch cuối)", "tʃ", "t", 0),
    ("job", "zob", "dʒ", "z", 0),
    ("people", "beople", "p", "b", 0),
    ("practice", "prastic", "k", "s", 0),
    ("think about it", "tink about it", "θ", "t", 0),
    ("very good", "bery good", "v", "b", 0),
    ("I like fish", "I like fis", "ʃ", "s", 2),
    ("wash the dishes", "woss the dishes", "ʃ", "s", 0),
    ("five years ago", "pive years ago", "f", "p", 0),
    ("read a book", "lead a book", "ɹ", "l", 0),
]


def recording_path(index, reading):
    return os.path.join(RECORDINGS_DIR, f"{TEXTS[index][0].replace(' ', '_')}-{reading}.wav")


class Handler(http.server.BaseHTTPRequestHandler):
    samples = {}  # index -> WAV bytes
    voice_model = None

    def reply(self, status, body=b"", content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def requested(self, kind):
        """(index, reading) of /<kind>/<index>[/<reading>], or None."""
        match = re.fullmatch(rf"/{kind}/(\d+)(?:/(right|wrong))?", self.path)
        return (int(match[1]), match[2]) if match and int(match[1]) < len(TEXTS) else None

    def do_GET(self):
        if self.path == "/":
            with open("record_voice.html", "rb") as page:
                return self.reply(200, page.read(), "text/html; charset=utf-8")
        if self.path == "/texts":
            texts = [
                {"text": text, "misread": misread, "done": [r for r in READINGS if os.path.exists(recording_path(i, r))]}
                for i, (text, misread, *_) in enumerate(TEXTS)
            ]
            return self.reply(200, json.dumps(texts).encode())
        sample = self.requested("sample")
        if sample:
            return self.reply(200, self.sample(sample[0]), "audio/wav")
        self.reply(404)

    def do_PUT(self):
        target = self.requested("recording")
        size = int(self.headers.get("Content-Length", 0))
        if not target or not target[1] or not 44 < size <= MAX_BYTES:
            return self.reply(400)
        with open(recording_path(*target), "wb") as file:
            file.write(self.rfile.read(size))
        self.reply(204)

    def sample(self, index):
        if index not in self.samples:
            audio, rate = self.voice_model.create(TEXTS[index][0], voice="af_heart", speed=0.9, lang="en-us")
            with tempfile.TemporaryDirectory() as folder:
                path = os.path.join(folder, "sample.wav")
                sf.write(path, audio, rate)
                with open(path, "rb") as file:
                    self.samples[index] = file.read()
        return self.samples[index]

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    os.makedirs(RECORDINGS_DIR, exist_ok=True)
    Handler.voice_model = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
    print(f"Open http://localhost:{PORT}", flush=True)
    # Threads, because browsers keep spare connections open and one would block the rest.
    http.server.ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
