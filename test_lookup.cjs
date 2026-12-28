const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

test('IPA arrives before translation and survives a translation timeout', { timeout: 5000 }, async t => {
    const app = express();
    app.use(express.json());
    let finish;
    const chat = (_, signal) => new Promise((resolve, reject) => {
        finish = () => resolve(JSON.stringify({ meaning: 'bờ sông' }));
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    require('./lookup')(app, chat, async () => 'bˈæŋk', 500);
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await require('node:events').once(server, 'listening');
    for (const timeout of [false, true]) {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/lookup', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
            body: JSON.stringify({ text: 'bank', sentence: 'bank', offset: 0 })
        });
        assert.match(response.headers.get('content-type'), /ndjson/);
        let data = '';
        for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
            data += chunk;
            if (!timeout && data.includes('\n')) finish();
        }
        const events = data.trim().split('\n').map(line => JSON.parse(line));
        assert.deepEqual(events[0], { ipa: 'bæŋk' });
        assert.deepEqual(events.at(-1), { ipa: 'bæŋk', meaning: timeout ? null : 'bờ sông' });
    }
});

test('selection lookup isolates failures and validates context', async t => {
    const app = express();
    app.use(express.json());
    let message;
    require('./lookup')(app, async messages => {
        message = messages[1].content;
        if (message.includes('[[bank]]')) throw Error('offline');
        if (message.includes('[[record]]')) return JSON.stringify({ meaning: message.endsWith(']].') ? 'đĩa' : 'thu âm' });
        return JSON.stringify({ meaning: 'bỏ cuộc' });
    }, async (command, { text }) => {
        if (text === 'missing') throw Error('offline');
        if (text === 'They record a record.') return 'ðeɪ ɹᵻkˈɔːɹd ɐ ɹˈɛkɚd.';
        if (text === 'I sat on the river bank.') return 'aɪ sˈæt ɔnðə ɹˈɪvɚ bˈæŋk.';
        return text === 'bank' ? 'bˈæŋk' : 'ɡˈɪv ˈʌp';
    });
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await require('node:events').once(server, 'listening');
    async function post(text, sentence = text, offset = 0) {
        return fetch('http://127.0.0.1:' + server.address().port + '/api/lookup', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, sentence, offset })
        });
    }
    for (const input of ['!', null, 'a'.repeat(121)]) assert.equal((await post(input)).status, 400);
    assert.equal((await post('bank', 'another sentence')).status, 400);
    assert.equal(message, undefined);
    assert.equal((await post('record', 'They record a record.', 6)).status, 400);
    const response = await post('give up', "Don't give up.", 6);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { meaning: 'bỏ cuộc', ipa: 'ɡɪv ʌp' });
    assert.equal(message, "Don't [[give up]].");
    assert.deepEqual(await (await post('bank', 'I sat on the river bank.', 19)).json(), { meaning: null, ipa: 'bæŋk' });
    const sentence = 'They record a record.';
    assert.deepEqual(await (await post('record', sentence, 5)).json(), { meaning: 'thu âm', ipa: 'ɹᵻkˈɔːɹd' });
    assert.deepEqual(await (await post('record', sentence, 14)).json(), { meaning: 'đĩa', ipa: 'ɹˈɛkɚd' });
    assert.deepEqual(await (await post('missing')).json(), { meaning: 'bỏ cuộc', ipa: null });
});
