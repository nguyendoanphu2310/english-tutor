const express = require('express');
const multer = require('multer');
const { spawn } = require('child_process');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });
const drillUpload = multer({ dest: 'uploads/', limits: { fileSize: 1_000_000 } }); // 30 s of audio
app.use(express.static('public'));
app.use(express.json());

// The one place a practice language is defined. English uses the bigger whisperModel "small":
// it writes a Vietnamese speaker's words down better than "base.en" (docs/tasks/2026121906).
// voice ids come from voices-v1.0.bin, kokoroLang is an espeak-ng code.
// checkPronunciation: pronunciation.py only knows English.
// Japanese is left out: espeak-ng reads kanji as "Japanese letter", so Kokoro cannot speak it here.
const LANGUAGES = {
    en: { name: 'English', label: 'English', whisperModel: 'small', whisperLang: 'en', voice: 'af_heart', kokoroLang: 'en-us', checkPronunciation: true },
    zh: { name: 'Mandarin Chinese', label: '中文', whisperModel: 'base', whisperLang: 'zh', voice: 'zf_xiaobei', kokoroLang: 'cmn' },
    fr: { name: 'French', label: 'Français', whisperModel: 'base', whisperLang: 'fr', voice: 'ff_siwis', kokoroLang: 'fr-fr' },
    es: { name: 'Spanish', label: 'Español', whisperModel: 'base', whisperLang: 'es', voice: 'ef_dora', kokoroLang: 'es' },
};
const DEFAULT_LANGUAGE = 'en';
// What the user falls back to, spoken or typed, when stuck.
const HELP_LANGUAGE = { whisperModel: 'small', whisperLang: 'vi' };
// The LLM reuses its work while the conversation only grows; dropping the oldest turn makes it read
// everything again (about 8 s here). So let it grow, then drop many turns at once.
const MAX_TURNS = 12;
const TURNS_KEPT_WHEN_FULL = 5;
const TTS_FILE_LIFETIME_MS = 60000;
const MAX_PRONUNCIATION_MISTAKES = 3;
const RECORDINGS_DIR = path.join(__dirname, 'recordings', 'talk');
const DRILL_LANGUAGE = 'en';
const MAX_DRILL_WORDS = 6;
const MAX_DRILL_LENGTH = 60;
const SLOW_SPEED = 0.6;

function buildSystemPrompt(lang) {
    const { name } = LANGUAGES[lang];
    return `You are a friendly native ${name} tutor. Have a natural, engaging conversation with the user in ${name}.
Keep your spoken reply concise (1-3 sentences) so the conversation flows naturally.
The user usually speaks, and a speech recogniser writes it down. It sometimes writes a wrong word that sounds similar, so a word that makes no sense was probably misheard: answer what the user most likely said.
ALWAYS respond in valid JSON format with exactly three keys, in this order:
{
  "reply": "Your natural conversational response in ${name}",
  "understood": "What the user really said in ${name}. Go through the message word by word: a word that does not fit the meaning was misheard, so write the similar-sounding word that fits (in English: 'I sleep in my bet' → 'I sleep in my bed', 'I bought some flesh milk' → 'I bought some fresh milk'). Keep every grammar mistake: wrong tense, missing -s and wrong articles are the user's own. If every word fits, copy the message unchanged.",
  "correction": "Written in Vietnamese: point out any grammar/vocabulary mistakes in the user's last message as it was written, including every difference from 'understood'. For a word that was probably misheard, say 'Có thể máy nghe nhầm' instead of calling it a mistake. Then give the more natural phrasing in ${name}. If their ${name} was already natural, write 'Tốt lắm! Không có lỗi.'"
}`;
}

// Single-user prototype: one conversation, reset when the practice language changes.
let turns = []; // answered turns the LLM still sees: { id, user, assistant }
let currentLanguage = DEFAULT_LANGUAGE;
let nextTurnId = 1;
// Settles when the latest turn has been saved or dropped, so the next one sees a complete history.
let previousTurn = Promise.resolve();

let speechWorker = null;

function startSpeechWorker() {
    const child = spawn('python', ['speech_worker.py'], { cwd: __dirname, stdio: ['pipe', 'pipe', 'inherit'] });
    const worker = { child, pending: new Map(), nextId: 1 };
    const fail = (reason) => {
        if (speechWorker === worker) speechWorker = null; // the next request starts a new one
        worker.pending.forEach(({ reject }) => reject(new Error(reason)));
        worker.pending.clear();
    };
    child.on('error', (err) => fail(`Cannot start speech worker: ${err.message}`));
    child.on('exit', (code) => fail(`Speech worker exited (${code})`));
    child.stdin.on('error', () => {}); // a dead worker is reported by 'exit'
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
        const { id, result, error } = JSON.parse(line);
        const request = worker.pending.get(id);
        worker.pending.delete(id);
        if (error) request?.reject(new Error(error));
        else request?.resolve(result);
    });
    return worker;
}

function callSpeechWorker(command, args) {
    speechWorker ??= startSpeechWorker();
    const { child, pending } = speechWorker;
    const id = speechWorker.nextId++;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        child.stdin.write(JSON.stringify({ id, command, args }) + '\n');
    });
}

// Letters that only Vietnamese uses, so accented French or Spanish does not match.
const VIETNAMESE_LETTERS = /[ăđơư\u1EA0-\u1EF9]/i;

// Added after the user's message, not to the system prompt: the LLM reuses its work on an
// unchanged beginning, and ordinary turns are not affected.
function withHelpRequest(userText, lang) {
    const { name } = LANGUAGES[lang];
    return `${userText}

[Note to the tutor: I used Vietnamese in this message because I do not know how to say it in ${name}. This time:
- "reply": two short ${name} sentences: how to say what I meant (or the meaning of the word I asked about), then an invitation to say it myself. No Vietnamese words here, because a voice that only speaks ${name} reads it aloud.
- "correction": in Vietnamese, start with 'Bạn có thể nói: ' and that ${name} sentence, then briefly explain its key words. If I asked what a word means, explain that word in Vietnamese instead. Do not correct my Vietnamese.]`;
}

// Resolves to { text, lang }; lang is the help language if the user switched to it. The tutor's last
// reply tells the recogniser what the conversation is about.
function transcribeAudio(filePath, lang, lastReply) {
    const { whisperModel, whisperLang } = LANGUAGES[lang];
    return callSpeechWorker('transcribe', {
        path: filePath,
        model: whisperModel,
        lang: whisperLang,
        help_model: HELP_LANGUAGE.whisperModel,
        help_lang: HELP_LANGUAGE.whisperLang,
        last_reply: lastReply
    });
}

function textToSpeech(text, outPath, lang, speed) {
    const { voice, kokoroLang } = LANGUAGES[lang];
    return callSpeechWorker('speak', { text, path: outPath, voice, lang: kokoroLang, speed });
}

// Event with the mispronounced words; mistakes is null when they could not be checked.
async function checkPronunciation(filePath, userText) {
    try {
        const mistakes = await callSpeechWorker('pronounce', { path: filePath, text: userText });
        return { type: 'pronunciation', mistakes: mistakes.slice(0, MAX_PRONUNCIATION_MISTAKES) };
    } catch (error) {
        console.error('Pronunciation check failed:', error.message);
        return { type: 'pronunciation', mistakes: null };
    }
}

// Streams the LLM answer and calls onText with everything received so far.
async function streamChat(messages, signal, onText) {
    const res = await fetch('http://localhost:9931/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages,
            stream: true,
            temperature: 0.7,
            chat_template_kwargs: { enable_thinking: false },
            response_format: { type: 'json_object' }
        }),
        signal
    });
    if (!res.ok) throw new Error(`LLM returned ${res.status}: ${await res.text()}`);

    let text = '';
    let buffer = '';
    for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
            if (!line.startsWith('data: ') || line.startsWith('data: [DONE]')) continue;
            const event = JSON.parse(line.slice('data: '.length));
            if (event.error) throw new Error(`LLM stream error: ${JSON.stringify(event.error)}`);
            const delta = event.choices[0]?.delta?.content;
            if (delta) {
                text += delta;
                onText(text);
            }
        }
    }
    return text;
}

const comparable = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Kept only on request, to measure recognition on the user's own voice (measure_recognition.py).
function saveRecording(filePath, heardText) {
    fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
    const name = path.join(RECORDINGS_DIR, String(Date.now()));
    fs.copyFileSync(filePath, `${name}.wav`);
    fs.writeFileSync(`${name}.heard.txt`, heardText);
}

// The finished "reply" string of a JSON object that may still be streaming, or null.
function completedReply(partialJson) {
    const match = partialJson.match(/"reply"\s*:\s*("(?:[^"\\]|\\.)*")/);
    return match ? JSON.parse(match[1]) : null;
}

async function createReplyAudio(reply, lang, speed = 1) {
    const name = `reply_${Date.now()}.wav`;
    const fullPath = path.join(__dirname, 'public', name);
    await textToSpeech(reply, fullPath, lang, speed);
    setTimeout(() => fs.rmSync(fullPath, { force: true }), TTS_FILE_LIFETIME_MS);
    return `/${name}`;
}

app.get('/api/languages', (req, res) => {
    res.json(Object.entries(LANGUAGES).map(([code, { label }]) => ({ code, label, canDrill: code === DRILL_LANGUAGE })));
});

// A turn is either spoken (audio) or typed (text). Responds with one JSON event per line: heard,
// reply, understood (when the LLM thinks words were misheard), correction, pronunciation (spoken
// English), done; or error.
app.post('/api/talk', upload.single('audio'), async (req, res) => {
    // The page cancels a turn when the user keeps talking; stop work for it and record nothing.
    const cancel = new AbortController();
    res.on('close', () => {
        if (!res.writableFinished) cancel.abort();
    });
    const { signal } = cancel;
    const send = (event) => {
        if (!signal.aborted && !res.writableEnded) res.write(JSON.stringify(event) + '\n');
    };
    res.type('application/x-ndjson');

    let finishTurn = () => {};
    try {
        const lang = req.body.language || DEFAULT_LANGUAGE;
        if (!Object.hasOwn(LANGUAGES, lang)) {
            res.status(400);
            return send({ type: 'error', error: 'Ngôn ngữ này chưa được hỗ trợ.' });
        }

        const typedText = (req.body.text || '').trim();
        if (!typedText && !req.file) {
            res.status(400);
            return send({ type: 'error', error: 'Tin nhắn trống.' });
        }

        const audioPath = typedText ? null : path.resolve(req.file.path);
        // The user kept talking over these turns; this one asks them again, merged. Only the
        // latest can have been saved: each one replaced the one before it.
        const replaced = (req.body.replaceTurns || '').split(',');
        const earlierTurns = () => (replaced.includes(turns.at(-1)?.id) ? turns.slice(0, -1) : turns);
        const lastTurn = lang === currentLanguage ? earlierTurns().at(-1) : null;
        const lastReply = lastTurn && JSON.parse(lastTurn.assistant).reply;
        const heard = typedText ? { text: typedText } : await transcribeAudio(audioPath, lang, lastReply);
        if (audioPath && process.env.SAVE_RECORDINGS === '1') saveRecording(audioPath, heard.text);
        signal.throwIfAborted();
        const userText = heard.text;
        const needsHelp = heard.lang === HELP_LANGUAGE.whisperLang || VIETNAMESE_LETTERS.test(typedText);
        if (!userText) {
            return send({ type: 'error', error: 'Không nghe rõ, anh nói lại nhé.' });
        }
        const turnId = String(nextTurnId++);
        send({ type: 'heard', turnId, userText });

        const waitFor = previousTurn;
        previousTurn = new Promise((resolve) => { finishTurn = resolve; });
        await waitFor;
        signal.throwIfAborted();

        if (lang !== currentLanguage) {
            turns = [];
            currentLanguage = lang;
        }
        const history = earlierTurns();

        const message = needsHelp ? withHelpRequest(userText, lang) : userText;
        const messages = [
            { role: 'system', content: buildSystemPrompt(lang) },
            ...history.flatMap((turn) => [
                { role: 'user', content: turn.user },
                { role: 'assistant', content: turn.assistant }
            ]),
            { role: 'user', content: message }
        ];

        // Speak the reply as soon as it is complete, while the correction is still being written.
        let replySent = null;
        const answer = await streamChat(messages, signal, (text) => {
            if (replySent) return;
            const reply = completedReply(text);
            if (!reply) return;
            replySent = createReplyAudio(reply, lang).then((audioUrl) => send({ type: 'reply', reply, audioUrl }));
            replySent.catch(() => {}); // a failed reply is reported where it is awaited below
        });
        signal.throwIfAborted();
        if (!replySent) throw new Error(`LLM answer has no reply: ${answer}`);
        const { correction = '', understood = '' } = JSON.parse(answer);

        const remembered = history.length < MAX_TURNS ? history : history.slice(-TURNS_KEPT_WHEN_FULL);
        turns = [...remembered, { id: turnId, user: message, assistant: answer }];
        finishTurn();

        await replySent;
        const misheard = !typedText && !needsHelp && understood && comparable(understood) !== comparable(userText);
        if (misheard) send({ type: 'understood', text: understood });
        send({ type: 'correction', correction });
        // Last, because a word that was misheard would get advice on the wrong word.
        const spokeIt = heard.lang === LANGUAGES[lang].whisperLang;
        if (spokeIt && LANGUAGES[lang].checkPronunciation && !signal.aborted) {
            send(await checkPronunciation(audioPath, misheard ? understood : userText));
        }
        send({ type: 'done' });
    } catch (error) {
        if (signal.aborted) return console.log('Turn cancelled');
        console.error(error);
        send({ type: 'error', error: 'Lỗi xử lý AI' });
    } finally {
        finishTurn();
        if (req.file) fs.rmSync(req.file.path, { force: true });
        res.end();
    }
});

// The words to practise without punctuation, or null when they are not 1 to 6 English words.
function drillText(input) {
    if (typeof input !== 'string' || input.length > MAX_DRILL_LENGTH) return null;
    if (/[^\p{P}\p{Z}A-Za-z0-9]/u.test(input)) return null; // e.g. Vietnamese letters
    const words = input.match(/[A-Za-z0-9][A-Za-z0-9'’]*/g) || [];
    return words.length > 0 && words.length <= MAX_DRILL_WORDS ? words.join(' ') : null;
}

// Answers the request itself when it is not one a drill can serve, and returns null.
function acceptDrill(req, res) {
    const { text: input, language } = req.body || {};
    const text = drillText(input);
    if (language !== DRILL_LANGUAGE) res.status(400).json({ error: 'Chỉ luyện phát âm được tiếng Anh.' });
    else if (!text) res.status(400).json({ error: `Hãy nhập từ 1 đến ${MAX_DRILL_WORDS} từ tiếng Anh.` });
    else return text;
    return null;
}

// How the words should sound. Also the way into a drill, so it refuses when nothing can be checked.
app.post('/api/drill/sample', async (req, res) => {
    const text = acceptDrill(req, res);
    if (!text) return;
    try {
        const words = await callSpeechWorker('describe', { text });
        if (!words) {
            return res.status(503).json({ error: 'Chưa cài model chấm phát âm nên không luyện được.' });
        }
        const audioUrl = await createReplyAudio(text, DRILL_LANGUAGE);
        const slowAudioUrl = await createReplyAudio(text, DRILL_LANGUAGE, SLOW_SPEED);
        res.json({ text, words, audioUrl, slowAudioUrl });
    } catch (error) {
        console.error('Drill sample failed:', error);
        res.status(500).json({ error: 'Không tạo được giọng mẫu.' });
    }
});

// One reading of the words: { matched, words } as pronunciation.py returns it. Never reaches the LLM.
app.post('/api/drill/check', drillUpload.single('audio'), async (req, res) => {
    try {
        const text = acceptDrill(req, res);
        if (!text) return;
        if (!req.file) return res.status(400).json({ error: 'Thiếu bản ghi âm.' });
        res.json(await callSpeechWorker('drill', { path: path.resolve(req.file.path), text }));
    } catch (error) {
        console.error('Drill check failed:', error);
        res.status(500).json({ error: 'Không chấm được lần đọc này.' });
    } finally {
        if (req.file) fs.rmSync(req.file.path, { force: true });
    }
});

speechWorker = startSpeechWorker(); // load the models before the first turn

app.listen(3000, '0.0.0.0', () => {
    console.log('App luyen noi dang chay tai: http://localhost:3000');
});