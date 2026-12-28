"""Synthetic acoustic checks and an optional integration run with the local models."""
import base64
import io
import json
import subprocess
import sys
import unittest

import numpy as np
import soundfile as sf

from shadow_metrics import contains_sample, measure


class PracticeTests(unittest.TestCase):
    def test_reflections_and_unrelated_audio(self):
        rng = np.random.default_rng(17)
        reference = rng.normal(size=32000)
        for count in (12, 30, 60):
            delays = rng.choice(1900, count, replace=False)
            room = sum(np.pad(reference, (d, 1900-d)) for d in delays) / np.sqrt(count)
            self.assertTrue(contains_sample(room + rng.normal(0, .05, len(room)), reference))
        self.assertFalse(contains_sample(rng.normal(size=32000), reference))
        self.assertFalse(contains_sample(np.zeros(32000), reference))

    def test_metrics(self):
        t = np.arange(16000) / 16000
        rising = np.sin(2*np.pi*(200*t + 50*t*t))
        falling = np.sin(2*np.pi*(200*t - 50*t*t))
        self.assertIsNone(measure(np.zeros(16000), 16000, 5))
        self.assertEqual(measure(rising, 16000, 5)["contour"], "lên")
        self.assertEqual(measure(falling, 16000, 5)["contour"], "xuống")
        paused = np.concatenate([rising, np.zeros(6400), falling])
        metrics = measure(np.pad(paused, (8000, 0)), 16000, 5)
        self.assertEqual(metrics["pauses"], [1.0])
        self.assertEqual(metrics["wpm"], 125)
        self.assertEqual(measure(rising, 16000, 5)["wpm"], 300)

    def test_worker(self):
        with subprocess.Popen([sys.executable, "speech_worker.py"], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE) as worker:
            def run(**args):
                request = dict(command="practice", args=args, id=1)
                worker.stdin.write((json.dumps(request) + "\n").encode())
                worker.stdin.flush()
                result = json.loads(worker.stdout.readline())
                self.assertIn("result", result, result.get("error"))
                return result["result"]

            text = "We store a message ID to prevent duplicate processing."
            slow = run(text=text, speed=.8)
            sample = run(text=text)
            self.assertLess(slow["metrics"]["wpm"], sample["metrics"]["wpm"])
            samples, rate = sf.read(io.BytesIO(base64.b64decode(sample["audio"])))
            pcm = np.interp(np.arange(0, len(samples), rate/16000), np.arange(len(samples)), samples)
            audio = base64.b64encode((pcm * 32000).astype("<i2")).decode()
            replay = np.pad(pcm * .3, (2400, 0))
            echo = base64.b64encode((replay * 32000).astype("<i2")).decode()
            self.assertEqual(run(text=text, sampleId=sample["sampleId"], audio=echo),
                             dict(retry=True, echo=True))
            delays = [0] + list(np.random.default_rng(42).integers(50, 1700, 19))
            room = sum(np.pad(pcm, (2400+d, 1700-d)) for d in delays) * .3 / np.sqrt(20)
            reflected = base64.b64encode((room * 32000).astype("<i2")).decode()
            self.assertEqual(run(text=text, sampleId=sample["sampleId"], audio=reflected),
                             dict(retry=True, echo=True))
            slower, slower_rate = sf.read(io.BytesIO(base64.b64decode(slow["audio"])))
            other = np.interp(np.arange(0, len(slower), slower_rate/16000), np.arange(len(slower)), slower)
            self.assertFalse(contains_sample(other, pcm))
            self.assertEqual(run(text=text, sampleId=slow["sampleId"], audio=audio), dict(retry=True))
            target = text.replace("store", "score")
            prompt = run(text=target, speed=.8)
            reading = run(text=target, sampleId=prompt["sampleId"], audio=audio)
            self.assertIn(dict(word="score", expected="k", heard="t"), reading["mistakes"])
            self.assertIn("store", run(text="", audio=audio)["heard"].lower())
            self.assertTrue(run(text=text, audio=base64.b64encode(bytes(32000)).decode())["retry"])


if __name__ == "__main__":
    unittest.main()
