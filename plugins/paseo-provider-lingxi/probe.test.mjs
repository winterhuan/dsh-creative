import assert from 'node:assert/strict';
import test from 'node:test';
import { probe } from './probe.mjs';

const hello = { id: 1, result: { protocol_version: '2026-08-13', capabilities: { session_subscribe: true } } };
const session = { id: 2, result: { session_id: 's' } };
const run = { id: 3, result: { run_id: 'r' } };
const sub = { id: 4, result: { subscription_id: 'sub' } };
const ids = { subscription_id: 'sub', session_id: 's', run_id: 'r' };
const numbers = Array.from({ length: 40 }, (_, i) => i + 1).join(' ');
const chunk = (delta, fields = {}) => ({
  method: 'session/subscription/event',
  params: { ...ids, event: 'component.content', data: { type: 'text', delta }, ...fields },
});
const end = { method: 'session/subscription/event', params: { ...ids, event: 'run.end' } };

function fixture(frames) {
  const sent = [];
  const reports = [];
  const result = probe({
    send: frame => sent.push(frame.method),
    receive: () => {
      assert.ok(frames.length, 'unexpected read');
      return frames.shift();
    },
  }, 'empty-workspace', report => reports.push(report));
  return { sent, reports, result };
}

test('session failure prevents sending and does not echo server details', async () => {
  const error = { code: -32603, message: 'private', data: { v7code: 500000001 } };
  const check = fixture([hello, { id: 2, error }]);
  await assert.rejects(check.result, { message: 'session/start: RPC -32603 (500000001)' });
  assert.deepEqual(check.sent, ['initialize', 'initialized', 'session/start']);
  assert.ok(!check.reports.some(report => report.inferenceAccess));
});

test('no accepted message without a run ID', async () => {
  const check = fixture([hello, session, { id: 3, result: {} }]);
  await assert.rejects(check.result, /Missing run_id/);
  assert.ok(!check.reports.some(report => report.message));
});

test('handles early content and ignores unrelated runs and reasoning', async () => {
  const check = fixture([hello, session, run, chunk('LINGXI-PROBE '), sub,
    chunk('wrong', { run_id: 'other' }), chunk('wrong', { session_id: 'other' }),
    chunk('wrong', { subscription_id: 'other' }), chunk('', { data: { type: 'reasoning', delta: 'wrong' } }),
    chunk(numbers), end]);
  await check.result;
  assert.deepEqual(check.reports.at(-1), { inferenceAccess: 'ok', message: 'answered', stream: 'complete', chunks: 2 });
});

test('a single complete response does not prove streaming', async () => {
  const check = fixture([hello, session, run, sub, chunk(`LINGXI-PROBE ${numbers}`), end]);
  await assert.rejects(check.result, /streaming unconfirmed/);
});

test('a dropped subscription is not successful completion', async () => {
  const check = fixture([hello, session, run, sub, chunk('LINGXI-PROBE '), chunk(numbers),
    { method: 'session/subscription/end', params: ids }]);
  await assert.rejects(check.result, /before run.end/);
});

test('rejects a mismatched answer and a failed run', async () => {
  await assert.rejects(fixture([hello, session, run, sub, chunk('a'), chunk('b'), end]).result, /Unexpected reply/);
  const failed = { ...end, params: { ...ids, event: 'run.error' } };
  await assert.rejects(fixture([hello, session, run, sub, failed]).result, /run.error/);
});
