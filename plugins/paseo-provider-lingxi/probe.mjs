/** Isolated Windows Lingxi app-server smoke test. */
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const protocol = '2026-08-13';
const marker = 'LINGXI-PROBE';
const prompt = `Do not use tools, files or the network. Reply with ${marker} followed by the numbers 1 through 40 in order, separated by spaces. No other text.`;

function requireId(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing ${field}`);
  return value;
}

/** Drive a single test run. The handshake alone is not authorization. */
export async function probe({ send, receive }, workspace, report) {
  let id = 0;
  const early = [];
  async function call(method, params) {
    report({ request: method });
    send({ jsonrpc: '2.0', id: ++id, method, params });
    while (true) {
      const message = await receive();
      // Notifications can precede the subscription acknowledgment.
      if (message.method) {
        if (method === 'session/subscribe') early.push(message);
        continue;
      }
      if (message.id !== id) throw new Error(`Unexpected response to ${method}`);
      if (message.error) {
        const { code, data } = message.error;
        const detail = String(data?.v7code ?? '');
        const reason = /^[a-zA-Z0-9_.-]{1,48}$/.test(detail) ? ` (${detail})` : '';
        throw new Error(`${method}: RPC ${Number(code)}${reason}`);
      }
      return message.result;
    }
  }

  const hello = await call('initialize', {
    protocol_version: protocol,
    client_info: { name: 'paseo-lingxi-probe', version: '0.1.0' },
    device_id: randomUUID(), device_name: 'local-probe', capabilities: {},
  });
  if (hello?.protocol_version !== protocol || !hello.capabilities?.session_subscribe) {
    throw new Error('Incompatible protocol or no subscription support');
  }
  send({ jsonrpc: '2.0', method: 'initialized', params: {} });
  report({ handshake: 'ok', protocol });
  const session = await call('session/start', {
    client_type: 'lingxi_claw', session_type: 'cowork_client', workspace_dir: workspace,
  });
  const session_id = requireId(session?.session_id, 'session_id');
  report({ session: 'created' });
  const run = await call('run/start', { session_id, agent_input: { text: prompt } });
  const run_id = requireId(run?.run_id, 'run_id');
  report({ message: 'accepted' });
  const sub = await call('session/subscribe', { session_id, run_id, cursor: 0 });
  const subscription = requireId(sub?.subscription_id, 'subscription_id');
  let text = '';
  let chunks = 0;
  while (true) {
    const { method, params } = early.shift() ?? await receive();
    if (params?.subscription_id !== subscription || params.session_id !== session_id || params.run_id !== run_id) continue;
    if (method === 'session/subscription/end') throw new Error('Subscription ended before run.end');
    if (method !== 'session/subscription/event') continue;
    const { event, data } = params;
    if (event === 'run.error' || event === 'run.cancelled') throw new Error(event);
    const visible = ['text', 'markdown', 'component_text', 'component_markdown'].includes(data?.type);
    if (event === 'component.content' && visible && typeof data.delta === 'string' && data.delta.length) {
      text += data.delta;
      report({ chunk: ++chunks, length: data.delta.length });
    }
    if (event === 'run.end') {
      if (data?.error || ['failed', 'cancelled', 'error'].includes(data?.status)) throw new Error('Unsuccessful run');
      const expected = [marker, ...Array.from({ length: 40 }, (_, i) => i + 1)].join(' ');
      if (text.trim().replace(/\s+/g, ' ') !== expected) throw new Error('Unexpected reply');
      if (chunks < 2) throw new Error('Only one text chunk; streaming unconfirmed');
      report({ inferenceAccess: 'ok', message: 'answered', stream: 'complete', chunks });
      return;
    }
  }
}

async function main() {
  const binary = join(process.env.APPDATA, 'WPS \u7075\u7280', 'app_server_link', 'service', 'lingxi.exe');
  const auth = process.env.LINGXI_AUTH_FILE && resolve(process.env.LINGXI_AUTH_FILE);
  if (auth && !(await stat(auth)).isFile()) throw new Error('Expected a WPS-provisioned authorization file');
  console.log(JSON.stringify({ authorizationSource: auth ? 'explicit-file' : 'none' }));
  const base = await realpath(tmpdir());
  const dir = await mkdtemp(join(base, 'lingxi-probe-'));
  let child;
  let closed;
  try {
    const workspace = join(dir, 'workspace');
    await mkdir(workspace);
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      /^(path|systemroot|windir|comspec|pathext|programfiles|programfiles\(x86\)|systemdrive)$/i.test(key)));
    for (const key of ['APPDATA', 'LOCALAPPDATA', 'HOME', 'USERPROFILE', 'TMP', 'TEMP']) env[key] = dir;
    const args = ['--stdin', '--data-dir', dir, '--auth-storage', auth ? 'file' : 'runtime'];
    if (auth) args.push('--auth-file', auth);
    child = spawn(binary, args, { cwd: dir, env, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    closed = new Promise(done => child.once('close', done));
    await once(child, 'spawn');
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
    const timer = setTimeout(() => child.kill(), 60_000);
    child.stdin.on('error', () => child.kill());
    try {
      await probe({
        send: message => child.stdin.write(JSON.stringify(message) + '\n'),
        async receive() {
          const line = await lines.next();
          if (line.done) throw new Error('App server stopped or timed out');
          try { return JSON.parse(line.value); } catch { throw new Error('Malformed RPC frame'); }
        },
      }, workspace, event => console.log(JSON.stringify(event)));
    } catch (error) {
      if (!auth && error.message.startsWith('session/start: RPC')) {
        throw new Error(`${error.message}; no independent authorization configured`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  } finally {
    if (child) {
      child.stdin.end();
      const fallback = setTimeout(() => child.kill(), 2000);
      await closed;
      clearTimeout(fallback);
    }
    const actual = await realpath(dir);
    if (actual !== dir || dirname(actual) !== base || !/^lingxi-probe-[a-zA-Z0-9]{6}$/.test(basename(actual))) {
      throw new Error('Refusing to clean an unexpected directory');
    }
    await rm(actual, { recursive: true, maxRetries: 3 });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    console.error(JSON.stringify({ passed: false, error: error.code ?? error.message }));
    process.exitCode = 1;
  });
}
