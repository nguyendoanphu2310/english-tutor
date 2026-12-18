const express = require('express');
const multer = require('multer');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(express.static('public'));
app.use(express.json());

let chatHistory = [
    {
        role: 'system',
        content: `You are a friendly native English tutor. Have a natural, engaging conversation with the user.
Keep your spoken reply concise (1-3 sentences) so the conversation flows naturally.
ALWAYS respond in valid JSON format with exactly two keys:
{
  "reply": "Your natural conversational response in English",
  "correction": "Point out any grammar/vocabulary mistakes in the user's last message and suggest a more natural phrasing. If their English was already natural, write 'Great job! No mistakes.'"
}`
    }
];

function transcribeAudio(filePath) {
    return new Promise((resolve, reject) => {
        const pyScript = `
import sys
from faster_whisper import WhisperModel
model = WhisperModel("base.en", device="cpu", compute_type="int8")
segments, _ = model.transcribe(sys.argv[1])
print(" ".join([s.text for s in segments]).strip())
`;
        execFile('python', ['-c', pyScript, filePath], (err, stdout, stderr) => {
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
function textToSpeech(text, outPath) {
    return new Promise((resolve, reject) => {
        const pyScript = `
import sys, soundfile as sf
from kokoro_onnx import Kokoro
kokoro = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
samples, sample_rate = kokoro.create(sys.argv[1], voice="af_heart", speed=1.0, lang="en-us")
sf.write(sys.argv[2], samples, sample_rate)
`;
        execFile('python', ['-c', pyScript, text, outPath], (err, stdout, stderr) => {
            if (err) return reject(stderr || err);
            resolve(outPath);
        });
    });
}
app.post('/api/talk', upload.single('audio'), async (req, res) => {
    try {
        const audioPath = req.file.path;
        const userText = await transcribeAudio(audioPath);
        fs.unlinkSync(audioPath);

        if (!userText) {
            return res.json({ error: 'Không nghe rõ, anh nói lại nhé.' });
        }

        chatHistory.push({ role: 'user', content: userText });

        // Gọi thẳng vào port 9931 đang chạy trên máy anh
        const llmRes = await fetch('http://localhost:9931/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: chatHistory.slice(-10),
                temperature: 0.7,
                chat_template_kwargs: { enable_thinking: false },
                response_format: { type: 'json_object' }
            })
        });


        const llmData = await llmRes.json();
        const rawContent = llmData.choices[0].message.content;
        chatHistory.push({ role: 'assistant', content: rawContent });

        let parsed;
        try {
            parsed = JSON.parse(rawContent);
        } catch {
            parsed = { reply: rawContent, correction: '' };
        }

        const ttsFile = `reply_${Date.now()}.wav`;
        const ttsFullPath = path.join(__dirname, 'public', ttsFile);
        // await textToSpeech(parsed.reply, ttsFullPath);


        await textToSpeech(parsed.reply, ttsFullPath);
        // Tự động xóa file mp3 sau 60 giây cho sạch ổ cứng
        setTimeout(() => {
            if (fs.existsSync(ttsFullPath)) fs.unlinkSync(ttsFullPath);
        }, 60000);

        res.json({
            userText,
            reply: parsed.reply,
            correction: parsed.correction,
            audioUrl: `/${ttsFile}`
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lỗi xử lý AI' });
    }
});

app.listen(3000, '0.0.0.0', () => {
    console.log('App luyen noi dang chay tai: http://localhost:3000');
});