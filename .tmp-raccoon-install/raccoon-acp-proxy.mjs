#!/usr/bin/env node
import { spawn } from 'node:child_process';
import readline from 'node:readline';

const runtime = '/Applications/商汤小浣熊.app/Contents/Resources/box-agent-runtime/bin/box-agent-acp';
const home = process.env.RACCOON_PROVIDER_HOME;
const defaultModel = process.env.RACCOON_DEFAULT_MODEL || 'raccoon-090dd3';

if (!home) {
  console.error('RACCOON_PROVIDER_HOME is required');
  process.exit(2);
}

const child = spawn(runtime, [], {
  env: {
    ...process.env,
    HOME: home,
    BOX_AGENT_HOME: home,
    BOX_AGENT_CONFIG_DIR: home,
    BOX_AGENT_USER_MCP_CONFIG_PATH: `${home}/mcp.system.json`,
    BOX_AGENT_SYSTEM_MCP_CONFIG_PATH: `${home}/mcp.system.json`,
    BOX_AGENT_MCP_CONFIG_PATH: `${home}/mcp.system.json`,
  },
  stdio: ['pipe', 'pipe', 'inherit'],
});

const models = new Map();
const sessions = new Set();

function write(message) {
  child.stdin.write(`${JSON.stringify(message)}\n`);
}

function reply(id, result) {
  write({ jsonrpc: '2.0', id, result });
}

const childOutput = readline.createInterface({ input: child.stdout });
childOutput.on('line', (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    process.stdout.write(`${line}\n`);
    return;
  }

  if (message.method === 'session/update' && message.params?.sessionId) {
    sessions.add(message.params.sessionId);
  }
  if (message.id !== undefined && message.result?.sessionId) {
    sessions.add(message.result.sessionId);
    models.set(message.result.sessionId, defaultModel);
  }
  process.stdout.write(`${JSON.stringify(message)}\n`);
});

child.on('exit', (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0));
});

const input = readline.createInterface({ input: process.stdin });
input.on('line', (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }

  const params = message.params || {};
  if (message.method === 'session/set_model') {
    const sessionId = params.sessionId;
    const model = params.modelId || params.model?.id || params.model;
    if (sessionId && model) models.set(sessionId, model);
    reply(message.id, {});
    return;
  }

  if (message.method === 'session/prompt') {
    const sessionId = params.sessionId;
    const model = (sessionId && models.get(sessionId)) || defaultModel;
    message.params = {
      ...params,
      _meta: {
        ...(params._meta || {}),
        llmBinding: {
          ...(params._meta?.llmBinding || {}),
          model,
        },
      },
    };
  }

  write(message);
});

input.on('close', () => child.stdin.end());
process.on('SIGTERM', () => child.kill('SIGTERM'));
process.on('SIGINT', () => child.kill('SIGINT'));
