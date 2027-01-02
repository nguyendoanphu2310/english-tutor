const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');

const repo = 'models--unsloth--Qwen4-35B-A3B-GGUF';
const variant = 'UD-IQ3_XXS';
const parts = ['00001', '00002'].map(n => 'Qwen4-35B-A3B-' + variant + '-' + n + '-of-00002.gguf');
const revision = /^[a-f0-9]{40}$/;

function snapshot(root, id) {
  const dir = path.join(root, 'snapshots', id);
  const folder = path.join(dir, variant);
  // Never descend into a linked snapshot or variant directory.
  for (const p of [dir, folder]) {
    if (!fs.lstatSync(p, { throwIfNoEntry: false })?.isDirectory()) return;
  }
  const files = parts.map(name => path.join(folder, name));
  for (const file of files) {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile() || !stat.size) return;
  }
  return { files, created: fs.lstatSync(folder).birthtimeMs };
}

function cleanup(cache, loaded) {
  const root = path.join(cache, repo);
  const snapshots = path.join(root, 'snapshots');
  if (![root, snapshots].every(p => fs.lstatSync(p).isDirectory())) return;
  // refs/main can change before a download finishes. Require the actual loaded path too.
  const main = () => fs.readFileSync(path.join(root, 'refs', 'main'), 'utf8').trim();
  const id = main();
  if (!revision.test(id)) return;
  const active = snapshot(root, id);
  if (!active || path.relative(active.files[0], loaded) !== '') return;

  for (const other of fs.readdirSync(snapshots)) {
    if (other === id || !revision.test(other)) continue;
    const old = snapshot(root, other);
    if (!old || old.created >= active.created || main() !== id) continue;
    // Leave other quantizations, vision files, shared blobs and partial downloads alone.
    for (const file of old.files) {
      fs.unlinkSync(file);
      console.log('[tutor] Removed old model file:', file);
    }
  }
}

function watchStartup(stream, cache) {
  let loaded;
  let ready = false;
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  lines.on('line', line => {
    const match = line.match(/load_model:\s+loading model '([^']+)'/);
    if (match) {
      loaded = match[1];
      ready = false;
    }
    if (loaded && /server_run_i\w*:\s+model loaded/.test(line)) ready = true;
    if (!ready || !/server_on_li\w*:\s+listening on http:\/\//.test(line)) return;
    lines.close();
    stream.resume(); // readline.close pauses the shared stderr pipe.
    try {
      cleanup(cache, loaded);
    } catch (error) {
      console.warn('[tutor] Model cleanup stopped:', error.message);
    }
  });
}

if (require.main === module) {
  const child = spawn(path.resolve('llama-server.exe'), process.argv.slice(2), {
    stdio: ['inherit', 'inherit', 'pipe'],
  });
  child.stderr.pipe(process.stderr, { end: false });
  const cache = process.env.LLAMA_CACHE;
  if (cache && path.isAbsolute(cache)) watchStartup(child.stderr, cache);
  child.on('error', error => {
    console.error(error.message);
    process.exitCode = 1;
  });
  child.on('close', code => { process.exitCode = code ?? 1; });
}

module.exports = { watchStartup };
