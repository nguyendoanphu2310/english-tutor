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

async function openPage(source, feedback) {
    const elements = {};
    const calls = [];
    const track = { stop() {} };
    const get = id => elements[id] ??= {
        value: '', textContent: '', maxLength: 800, pause() {}, load() {}, removeAttribute() {}, focus() {}, replaceChildren() {}
    };
    vm.runInNewContext(fs.readFileSync('public/studio.js', 'utf8'), {
        document: { getElementById: get }, window: { addEventListener() {} },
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
            return Response.json(url === '/interview.json' ? LESSONS
                : url.endsWith('/sample') ? { audio: 'YQ==' }
                : url.endsWith('/answer') ? { heard: 'Because it work.' }
                : url.endsWith('/interview') ? feedback : { language: 'a', technical: 'b', retry: 'c' });
        }
    });
    get('sourceKind').value = source;
    await get('sourceKind').onchange();
    return { get, calls };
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
