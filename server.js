const express = require('express');
const multer = require('multer');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(express.static('public'));
app.use(express.json());

// The one place a practice language is defined. whisperModel "base.en" is English-only;
// "base" is multilingual. voice ids come from voices-v1.0.bin, kokoroLang is an espeak-ng code.
// Japanese is left out: espeak-ng reads kanji as "Japanese letter", so Kokoro cannot speak it here.
const LANGUAGES = {
    en: { name: 'English', label: 'English', whisperModel: 'base.en', whisperLang: 'en', voice: 'af_heart', kokoroLang: 'en-us' },
    zh: { name: 'Mandarin Chinese', label: '中文', whisperModel: 'base', whisperLang: 'zh', voice: 'zf_xiaobei', kokoroLang: 'cmn' },
    fr: { name: 'French', label: 'Français', whisperModel: 'base', whisperLang: 'fr', voice: 'ff_siwis', kokoroLang: 'fr-fr' },
    es: { name: 'Spanish', label: 'Español', whisperModel: 'base', whisperLang: 'es', voice: 'ef_dora', kokoroLang: 'es' },
};
const DEFAULT_LANGUAGE = 'en';
const HISTORY_SENT_TO_LLM = 10;

function buildSystemPrompt(lang) {
    const { name } = LANGUAGES[lang];
    return `You are a friendly native ${name} tutor. Have a natural, engaging conversation with the user in ${name}.
Keep your spoken reply concise (1-3 sentences) so the conversation flows naturally.
ALWAYS respond in valid JSON format with exactly two keys:
{
  "reply": "Your natural conversational response in ${name}",
  "correction": "Written in Vietnamese: point out any grammar/vocabulary mistakes in the user's last message and give the more natural phrasing in ${name}. If their ${name} was already natural, write 'Tốt lắm! Không có lỗi.'"
}`;
}

// Python's piped stdout defaults to the locale code page (cp1252 here), which cannot print
// Japanese or Chinese transcripts.
const PYTHON_ENV = { ...process.env, PYTHONIOENCODING: 'utf-8' };

// Single-user prototype: one conversation, reset when the practice language changes.
let chatHistory = [];
let currentLanguage = DEFAULT_LANGUAGE;

function transcribeAudio(filePath, lang) {
    const { whisperModel, whisperLang } = LANGUAGES[lang];
    return new Promise((resolve, reject) => {
        const pyScript = `
import sys
from faster_whisper import WhisperModel
model = WhisperModel(sys.argv[2], device="cpu", compute_type="int8")
segments, _ = model.transcribe(sys.argv[1], language=sys.argv[3])
print(" ".join([s.text for s in segments]).strip())
`;
        execFile('python', ['-c', pyScript, filePath, whisperModel, whisperLang], { env: PYTHON_ENV }, (err, stdout, stderr) => {
            if (err) return reject(stderr || err);
            resolve(stdout.trim());
        });
    });
}

/* function textToSpeech(text, outPath) {
    return new Promise((resolve, reject) => {
        execFile('edge-tts', ['--voice', 'en-US-AriaNeural', '--text', text, '--write-media', outPath], (err) => {
            if (err) return reject(err);
            resolve(outPath);
        });
    });
} */
function textToSpeech(text, outPath, lang) {
    const { voice, kokoroLang } = LANGUAGES[lang];
    return new Promise((resolve, reject) => {
        const pyScript = `
import sys, soundfile as sf
from kokoro_onnx import Kokoro
kokoro = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
samples, sample_rate = kokoro.create(sys.argv[1], voice=sys.argv[3], speed=1.0, lang=sys.argv[4])
sf.write(sys.argv[2], samples, sample_rate)
`;
        execFile('python', ['-c', pyScript, text, outPath, voice, kokoroLang], { env: PYTHON_ENV }, (err, stdout, stderr) => {
            if (err) return reject(stderr || err);
            resolve(outPath);
        });
    });
}
app.get('/api/languages', (req, res) => {
    res.json(Object.entries(LANGUAGES).map(([code, { label }]) => ({ code, label })));
});

app.post('/api/talk', upload.single('audio'), async (req, res) => {
    // The page cancels a turn when the user keeps talking; stop work for it and record nothing.
    const llmAbort = new AbortController();
    let aborted = false;
    res.on('close', () => {
        if (!res.writableFinished) {
            aborted = true;
            llmAbort.abort();
        }
    });

    try {
        const lang = req.body.language || DEFAULT_LANGUAGE;
        if (!Object.hasOwn(LANGUAGES, lang)) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Ngôn ngữ này chưa được hỗ trợ.' });
        }
        if (lang !== currentLanguage) {
            chatHistory = [];
            currentLanguage = lang;
        }

        const audioPath = req.file.path;
        const userText = await transcribeAudio(audioPath, lang);
        fs.unlinkSync(audioPath);
        if (aborted) return console.log('Turn cancelled after STT');

        if (!userText) {
            return res.json({ error: 'Không nghe rõ, anh nói lại nhé.' });
        }

        // replace=1: this turn re-asks the last answered turn, merged with what the user added.
        const history = [...chatHistory];
        if (req.body.replace === '1' && history.at(-1)?.role === 'assistant') {
            history.splice(-2, 2);
        }
        history.push({ role: 'user', content: userText });

        // Gọi thẳng vào port 9931 đang chạy trên máy anh
        const llmRes = await fetch('http://localhost:9931/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    { role: 'system', content: buildSystemPrompt(lang) },
                    ...history.slice(-HISTORY_SENT_TO_LLM)
                ],
                temperature: 0.7,
                chat_template_kwargs: { enable_thinking: false },
                response_format: { type: 'json_object' }
            }),
            signal: llmAbort.signal
        });

        const llmData = await llmRes.json();
        if (aborted) return console.log('Turn cancelled after LLM');
        const rawContent = llmData.choices[0].message.content;
        history.push({ role: 'assistant', content: rawContent });

        let parsed;
        try {
            parsed = JSON.parse(rawContent);
        } catch {
            parsed = { reply: rawContent, correction: '' };
        }

        const ttsFile = `reply_${Date.now()}.wav`;
        const ttsFullPath = path.join(__dirname, 'public', ttsFile);
        // await textToSpeech(parsed.reply, ttsFullPath);


        await textToSpeech(parsed.reply, ttsFullPath, lang);
        // Tự động xóa file mp3 sau 60 giây cho sạch ổ cứng
        setTimeout(() => {
            if (fs.existsSync(ttsFullPath)) fs.unlinkSync(ttsFullPath);
        }, 60000);
        if (aborted) {
            fs.unlinkSync(ttsFullPath);
            return console.log('Turn cancelled during TTS');
        }

        chatHistory = history;

        res.json({
            userText,
            reply: parsed.reply,
            correction: parsed.correction,
            audioUrl: `/${ttsFile}`
        });
    } catch (error) {
        if (aborted) return console.log('Turn cancelled');
        console.error(error);
        res.status(500).json({ error: 'Lỗi xử lý AI' });
    }
});

app.listen(3000, '0.0.0.0', () => {
    console.log('App luyen noi dang chay tai: http://localhost:3000');
});