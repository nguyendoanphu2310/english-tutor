const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const LESSONS = JSON.parse(fs.readFileSync('public/interview.json', 'utf8'));

test('every topic has a question and a follow-up and nothing that answers them', () => {
    assert.equal(LESSONS.length, 10);
    assert.equal(new Set(LESSONS.map(({ id }) => id)).size, 10);
    for (const lesson of LESSONS) {
        assert.deepEqual(Object.keys(lesson), ['id', 'title', 'question', 'followUp']);
        for (const question of [lesson.question, lesson.followUp]) assert.ok(question.trim() && question.length <= 250);
    }
});

// storage stands for the browser: pass the same Map again to reload the page.
async function openPage(source, feedback, storage = new Map()) {
    const elements = {};
    const calls = [];
    const track = { stop() {} };
    const get = id => elements[id] ??= {
        value: '', textContent: '', maxLength: 800, pause() {}, load() {}, removeAttribute() {}, focus() {}, replaceChildren() {}
    };
    vm.runInNewContext(fs.readFileSync('public/studio.js', 'utf8'), {
        document: { getElementById: get, createElement: () => ({ append() {} }) },
        localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
        confirm: () => true, window: { addEventListener() {} },
        Intl, AbortController, AbortSignal, URL, Option: class {},
        Blob, btoa, setTimeout, clearTimeout, micQueue: Promise.resolve(),
        navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) } },
        MediaRecorder: class {
            start() { setImmediate(() => get('finishTake').onclick()); }
            stop() { this.state = 'inactive'; this.onstop(); }
        },
        OfflineAudioContext: class { async decodeAudioData() { return { getChannelData: () => new Float32Array(1) }; } },
        float32ToWav: () => new Blob([new Uint8Array(46)]),
        describeMistake: () => 'thiếu âm s',
        Audio: class { async play() { this.onended(); } pause() {} },
        fetch: async (url, options) => {
            calls.push({ url, body: options && JSON.parse(options.body) });
            if (url.endsWith('/questions') && !feedback) return new Response('', { status: 502 });
            return Response.json(url === '/interview.json' ? LESSONS
                : url.endsWith('/sample') ? { audio: 'YQ==' }
                : url.endsWith('/answer') ? { heard: 'Because it work.' }
                : url.endsWith('/questions') ? feedback
                : url.endsWith('/interview') ? feedback : { language: 'a', technical: 'b', retry: 'c' });
        }
    });
    get('sourceKind').value = source;
    await get('sourceKind').onchange();
    return { get, calls, storage };
}
const LANGUAGE = { spelling: 'Không có.', grammar: 'it work → it works', corrected: 'Because it works.' };

async function answerFollowUp(feedback) {
    const page = await openPage('interview', feedback);
    const { get } = page;
    get('interviewTopic').value = LESSONS[0].id;
    get('interviewTopic').onchange();
    get('followUp').onclick();
    await get('freeAnswer').onclick();
    await get('evaluate').onclick();
    return page;
}

test('choosing a topic opens the question at once, heard before it is read', async () => {
    const { get } = await openPage('interview');
    get('interviewTopic').value = LESSONS[0].id;
    get('interviewTopic').onchange();
    assert.equal(get('lesson').hidden, false);
    assert.equal(get('questionText').textContent, LESSONS[0].question);
    assert.equal(get('questionText').hidden, true);
    assert.equal(get('level').hidden, true);
    assert.equal(get('guided').hidden, true);
    assert.equal(get('freeAnswer').hidden, false);
    get('showQuestion').onclick();
    assert.equal(get('questionText').hidden, false);
    get('followUp').onclick();
    assert.equal(get('questionText').textContent, LESSONS[0].followUp);
    assert.equal(get('questionText').hidden, true);
    get('followUp').onclick();
    assert.equal(get('questionText').textContent, LESSONS[0].question);
});

test('feedback on an answer covers only its English and survives hearing the question again', async () => {
    const { get, calls } = await answerFollowUp({ language: LANGUAGE, mistakes: [{ word: 'works', expected: 's', heard: '' }] });
    assert.equal(calls.find(c => c.url.endsWith('/answer')).body.interview, true);
    const { url, body } = calls.at(-1);
    assert.equal(url, '/api/practice/interview');
    assert.deepEqual(body, { text: 'Because it work.', question: LESSONS[0].followUp, audio: 'AAA=' });
    const feedback = get('studioNote').textContent;
    assert.equal(feedback, 'Chính tả\nKhông có.\n\nNgữ pháp\nit work → it works\n\nCâu đã sửa\nBecause it works.\n\nPhát âm\nworks · thiếu âm s');
    await get('hearQuestion').onclick();
    assert.equal(calls.at(-1).body.text, LESSONS[0].followUp);
    assert.equal(get('studioNote').textContent, feedback);
});

test('a missing half of the feedback is named and the other half is kept', async () => {
    const noModel = await answerFollowUp({ language: null, mistakes: [] });
    assert.match(noModel.get('studioNote').textContent, /Chưa sửa được chính tả và ngữ pháp[^]*Chưa phát hiện âm cần luyện/);
    const noSounds = await answerFollowUp({ language: LANGUAGE, mistakes: null });
    assert.match(noSounds.get('studioNote').textContent, /Because it works\.[^]*Chưa chấm được phát âm/);
});

test('other sources still show the question, start guided and are reviewed on content', async () => {
    const { get, calls } = await openPage('paste');
    for (const [id, value] of Object.entries({ promptText: 'Shown?', scriptText: 'One. Two.', claims: 'A.' })) get(id).value = value;
    get('confirmLesson').onclick();
    assert.equal(get('questionText').hidden, false);
    assert.equal(get('interviewTools').hidden, true);
    assert.equal(get('level').hidden, false);
    assert.equal(get('guided').hidden, false);
    assert.equal(get('draft').hidden, false);
    get('transcript').value = 'One.';
    await get('evaluate').onclick();
    assert.deepEqual(calls, [{ url: '/api/practice/review', body: { text: 'One.', question: 'Shown?', facts: 'A.' } }]);
    assert.match(get('studioNote').textContent, /Kỹ thuật · b/);
});

const GENERATED = {
    title: 'Node.js', questions: Array.from({ length: 6 }, (_, i) => ({ question: `Question ${i + 1}?`, followUp: `Why ${i + 1}?` }))
};
async function create(page, topic) {
    page.get('material').value = topic;
    await page.get('createInterview').onclick();
}

test('a generated interview opens, runs to its last question and survives a reload', async () => {
    const page = await openPage('interview', GENERATED);
    const { get, calls, storage } = page;
    await create(page, 'Node.js');
    assert.deepEqual(calls.at(-1).body, { text: 'Node.js', avoid: [] });
    assert.equal(get('material').value, '');
    assert.equal(get('questionText').textContent, 'Question 1?');
    assert.match(get('interviewName').textContent, /^Node\.js · .+ · 1 \/ 6$/);
    assert.equal(get('deleteInterview').hidden, false);
    await get('freeAnswer').onclick();
    get('followUp').onclick();
    for (let i = 2; i <= 6; i++) {
        assert.equal(get('nextQuestion').disabled, false);
        get('nextQuestion').onclick();
        assert.equal(get('questionText').textContent, `Question ${i}?`);
        assert.equal(get('questionText').hidden, true);
        assert.equal(get('transcriptBox').hidden, true);
    }
    assert.equal(get('nextQuestion').disabled, true);

    const reloaded = await openPage('interview', GENERATED, storage);
    const [{ id }] = JSON.parse(storage.get('generatedInterviews'));
    reloaded.get('interviewTopic').value = id + ':2';
    reloaded.get('interviewTopic').onchange();
    assert.equal(reloaded.get('questionText').textContent, 'Question 3?');
    await create(reloaded, 'node.js');
    assert.deepEqual(reloaded.calls.at(-1).body.avoid, GENERATED.questions.flatMap(q => [q.question, q.followUp]));
});

test('deleting removes only the open interview and the built-in questions cannot be deleted', async () => {
    const storage = new Map([['generatedInterviews', JSON.stringify(['1', '2'].map(id => ({ id, topic: id, ...GENERATED })))]]);
    const { get } = await openPage('interview', undefined, storage);
    get('interviewTopic').value = '1:0';
    get('interviewTopic').onchange();
    get('deleteInterview').onclick();
    assert.deepEqual(JSON.parse(storage.get('generatedInterviews')).map(({ id }) => id), ['2']);
    assert.equal(get('lesson').hidden, true);
    get('interviewTopic').value = LESSONS[0].id;
    get('interviewTopic').onchange();
    assert.equal(get('deleteInterview').hidden, true);
    assert.equal(get('nextQuestion').disabled, false);
});

test('a failed or cancelled creation saves nothing', async () => {
    const failed = await openPage('interview');
    await create(failed, 'Node.js');
    assert.match(failed.get('studioNote').textContent, /Không tạo được buổi phỏng vấn/);
    assert.equal(failed.get('material').value, 'Node.js');
    assert.equal(failed.storage.size, 0);

    const cancelled = await openPage('interview', GENERATED);
    const creating = create(cancelled, 'Node.js');
    cancelled.get('abortTake').onclick();
    await creating;
    assert.equal(cancelled.storage.size, 0);

    await create(cancelled, ' ');
    assert.equal(cancelled.calls.filter(c => c.url.endsWith('/questions')).length, 1);
});

// The rules for what the model wrote live in server.js, which starts the speech worker when loaded.
test('the server retries once when the model repeats a question or leaves one out', async () => {
    const server = fs.readFileSync('server.js', 'utf8');
    const part = (from, to) => server.slice(server.indexOf(from), server.indexOf(to));
    const answers = [];
    const generate = vm.runInNewContext([
        part('const comparable', '// Kept only on request'), part('const validField', 'const INTERVIEW_LENGTH'),
        part('const INTERVIEW_LENGTH', 'const INTERVIEW_EXAMPLES'), "const QUESTIONS_PROMPT = '';",
        part('async function generateInterview', "app.post('/api/practice/:action'"), 'generateInterview'
    ].join('\n'), { streamChat: async () => JSON.stringify(answers.shift()) });
    const written = changes => ({
        title: 'T', ...Object.fromEntries(GENERATED.questions.flatMap((q, i) => [[`question${i + 1}`, q.question], [`followUp${i + 1}`, q.followUp]])), ...changes
    });
    const ask = (...given) => { answers.splice(0, Infinity, ...given); return generate('x', ['Asked before?']); };

    const { questions } = await ask(written({ question2: 'asked BEFORE' }), written());
    assert.equal(JSON.stringify(questions), JSON.stringify(GENERATED.questions));
    for (const bad of [{ question2: 'Asked before?' }, { question2: 'Question 1?' }, { followUp6: '' }, { followUp6: 'a'.repeat(251) }, { title: undefined }]) {
        await assert.rejects(ask(written(bad), written(bad)), /repeated questions or left some out/);
        assert.equal(answers.length, 0);
    }
});
