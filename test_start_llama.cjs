const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { PassThrough } = require('node:stream');
const { setTimeout: delay } = require('node:timers/promises');
const { watchStartup } = require('./start-llama.cjs');

async function fixture(t) {
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'tutor-test-'));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  const root = path.join(cache, 'models--unsloth--Qwen4-35B-A3B-GGUF');
  function make(id) {
    const folder = path.join(root, 'snapshots', id.repeat(40), 'UD-IQ3_XXS');
    fs.mkdirSync(folder, { recursive: true });
    return ['00001', '00002'].map(n => {
      const file = path.join(folder, 'Qwen4-35B-A3B-UD-IQ3_XXS-' + n + '-of-00002.gguf');
      fs.writeFileSync(file, 'GGUF');
      return file;
    });
  }
  const old = make('a');
  await delay(30);
  const active = make('b');
  fs.mkdirSync(path.join(root, 'refs'));
  fs.writeFileSync(path.join(root, 'refs', 'main'), 'b'.repeat(40));
  const stream = new PassThrough();
  watchStartup(stream, cache);
  const loading = file => stream.write("I srv    load_model: loading model '" + file + "'\n");
  const ready = () => stream.write('I srv  server_run_i: model loaded\nI srv  server_on_li: listening on http://localhost:9931\n');
  return { old, active, stream, loading, ready };
}

test('remove only older model parts after successful startup', async t => {
  const { old, active, stream, loading, ready } = await fixture(t);
  const other = path.join(path.dirname(old[0]), 'other.gguf');
  fs.writeFileSync(other, 'keep');
  loading(active[0]);
  assert.ok(old.every(fs.existsSync));
  ready();
  assert.ok(!old.some(fs.existsSync));
  assert.ok([...active, other].every(fs.existsSync));
  assert.equal(stream.isPaused(), false);
});

for (const scenario of ['failed download', 'failed load', 'fallback', 'missing shard']) {
  test('keep old model on ' + scenario, async t => {
    const { old, active, stream, loading, ready } = await fixture(t);
    if (scenario === 'missing shard') fs.unlinkSync(active[1]);
    if (scenario !== 'failed download') loading(scenario === 'fallback' ? old[0] : active[0]);
    if (scenario !== 'failed load') ready();
    stream.end();
    assert.ok(old.every(fs.existsSync));
  });
}
