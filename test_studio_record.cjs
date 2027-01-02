const assert = require('node:assert/strict');
const { test } = require('node:test');
const vm = require('node:vm');
const source = require('node:fs').readFileSync('public/studio.js', 'utf8');

test('replaying a reading sample preserves the take and feedback until the next part', async () => {
    const elements = {};
    const get = id => elements[id] ??= {};
    const take = Object.assign(get('take'), {
        pause() {}, load() {}, removeAttribute() { this.src = ''; }
    });
    const players = [];
    const calls = [];
    const metrics = {wpm: 123, pauses: []};
    const track = {stop() {}};
    vm.runInNewContext(source, {
        document: {getElementById: get}, window: {addEventListener() {}},
        Intl, AbortController, AbortSignal, URL, Blob, btoa, setTimeout, clearTimeout,
        micQueue: Promise.resolve(),
        navigator: {mediaDevices: {getUserMedia: async () => ({
            getTracks: () => [track], getAudioTracks: () => [track]
        })}},
        Audio: class {
            constructor(src) { this.src = src; players.push(this); }
            async play() { if (players.length === 1) this.onended(); }
            pause() { this.paused = true; }
        },
        MediaRecorder: class {
            start() { setImmediate(() => get('finishTake').onclick()); }
            stop() { this.state = 'inactive'; this.onstop(); }
        },
        OfflineAudioContext: class {
            async decodeAudioData() { return {getChannelData: () => new Float32Array(1)}; }
        },
        float32ToWav: () => new Blob([new Uint8Array(46)]),
        fetch: async url => {
            calls.push(url);
            return Response.json(url.endsWith('/sample') ? {audio: 'YQ==', metrics}
                : {heard: 'Reading one', metrics, mistakes: []});
        }
    });
    get('scriptText').value = 'Reading one. Reading two.';
    get('level').selectedIndex = 1;
    get('level').onchange();
    await get('repeatSample').onclick();
    const url = take.src;
    const note = get('studioNote').textContent;
    assert.match(url, /^blob:/);
    assert.match(note, /Reading one/);
    const listen = get('listenSample');
    await listen.onclick();
    assert.equal(players[1].src, players[0].src);
    players[1].onended();
    await listen.onclick();
    take.onplay();
    assert.ok(players[2].paused);
    await listen.onclick();
    players[3].onerror();
    assert.equal(take.src, url);
    assert.equal(take.hidden, false);
    assert.equal(get('studioNote').textContent, note);
    assert.deepEqual(calls, ['/api/practice/sample', '/api/practice/read']);
    get('nextPart').onclick();
    assert.ok(take.hidden);
    assert.equal(get('studioNote').textContent, '');
});
async function microphoneRequest(button) {
    const elements = {};
    const get = id => elements[id] ??= {pause() {}, load() {}, removeAttribute() {}};
    let requested;
    vm.runInNewContext(source, {
        document: {getElementById: get}, window: {addEventListener() {}},
        Intl, AbortController, AbortSignal, URL,
        micQueue: Promise.resolve(),
        navigator: {mediaDevices: {getUserMedia: async options => {
            requested = JSON.parse(JSON.stringify(options));
            throw new Error('no microphone in this test');
        }}},
        Audio: class {
            async play() { this.onended(); }
            pause() {}
        },
        fetch: async () => Response.json({audio: 'YQ=='})
    });
    get('scriptText').value = 'Reading one.';
    get('level').selectedIndex = 1;
    get('level').onchange();
    await get(button).onclick();
    return requested;
}

test('shadowing keeps the voice spoken over the sample', async () => {
    assert.deepEqual(await microphoneRequest('shadowSample'),
        {audio: {echoCancellation: false, noiseSuppression: false}});
});
test('separate reading and free answers keep echo cancellation', async () => {
    for (const button of ['repeatSample', 'freeAnswer'])
        assert.deepEqual(await microphoneRequest(button), {audio: {echoCancellation: true}});
});

const functions = source.slice(source.indexOf('function record('), source.indexOf('async function encode('));

function start(shadow = true) {
    const button = {}, track = {}, controller = new AbortController();
    let player, timer, stopped = false;
    const record = vm.runInNewContext(functions + '\nrecord', {
        Blob, note() {}, $: () => button,
        setTimeout(fn, ms) { return timer = {fn, ms}; },
        clearTimeout() { timer = null; },
        Audio: class {
            constructor() { player = this; }
            async play() {}
            pause() {}
        },
        MediaRecorder: class {
            start() { this.state = 'recording'; }
            stop() { this.state = 'inactive'; stopped = true; this.onstop(); }
        }
    });
    const done = record({getTracks: () => [], getAudioTracks: () => [track]},
        controller.signal, shadow && {audio: 'mock'});
    return {done, button, controller, player, timer: () => timer, stopped: () => stopped};
}

test('83.729s shadow playback has no cutoff and gets a five second tail', async () => {
    const take = start();
    take.player.currentTime = 83.729;
    assert.equal(take.timer(), undefined);
    assert.equal(take.stopped(), false);
    take.player.onended();
    await Promise.resolve();
    assert.equal(take.timer().ms, 5000);
    take.timer().fn();
    await take.done;
    assert.ok(take.stopped());
});
test('manual stop, abort and separate reading timeout', async () => {
    const manual = start();
    manual.button.onclick();
    await manual.done;
    const aborted = start();
    aborted.controller.abort();
    await aborted.done;
    assert.ok(!aborted.timer());
    const reading = start(false);
    assert.equal(reading.timer().ms, 60000);
    reading.timer().fn();
    await reading.done;
});
