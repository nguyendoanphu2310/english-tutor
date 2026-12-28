// Run against the local models, on an ephemeral loopback port.
const assert = require('node:assert/strict');
const express = require('express');
const listen = express.application.listen;
express.application.listen = function () {
    const server = listen.call(this, 0, '127.0.0.1', async () => {
        try {
            await check('http://127.0.0.1:' + server.address().port + '/api/practice/');
            process.exit(0);
        } catch (e) {
            console.error(e);
            process.exit(1);
        }
    });
};
require('./server');

async function check(url) {
    async function post(action, data, status = 200) {
        const res = await fetch(url + action, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
            signal: AbortSignal.timeout(90000)
        });
        assert.equal(res.status, status, action);
        assert.equal(res.headers.get('cache-control'), 'no-store');
        if (status === 200) return res.json();
    }
    await post('sample', {text:'a'.repeat(501),speed:1}, 400);
    await post('draft', {source:'chat',text:''}, 400);
    await post('review', {text:'yes',question:'Why?'}, 400);
    const question = 'How do you prevent duplicate processing when a RabbitMQ message is redelivered?';
    const facts = 'The consumer stores processed message IDs and skips IDs already in the database.';
    for (const [source,text] of [['topic','RabbitMQ'],['paste',facts],['chat','User: Tôi dùng Redis để lưu ID đã xử lý.']]) {
        const draft = await post('draft',{source,text});
        console.log(source,draft);
        assert.ok(draft.text.length <= 500 && draft.question.length <= 250 && draft.facts.length <= 800);
        if (source === 'topic') assert.match(draft.question + draft.text,/RabbitMQ/i);
        if (source === 'chat') {
            assert.match(draft.text, /Redis/i);
            assert.doesNotMatch(draft.text, /TTL|expir|Hash/i);
        }
    }
    const examples = [
        ['We remember handled IDs in a database and ignore repeats.', /đúng|tương đương|phù hợp/i],
        ['We process every message again even if its ID is already stored.', /mâu thuẫn/i],
        ['Our system handles ten million requests per second.', /chưa đủ căn cứ/i]
    ];
    for (const [text, expected] of examples) {
        const review = await post('review', {question, facts, text});
        console.log(review);
        assert.match(review.technical, expected);
    }
    const sample = await post('sample',{text:facts,speed:0.8});
    assert.ok(sample.audio.startsWith('UklGR') && sample.metrics.wpm > 0);
    assert.deepEqual(await post('read',{text:facts,sampleId:sample.sampleId,audio:Buffer.alloc(32000).toString('base64')}),{retry:true});
}
