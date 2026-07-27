const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const { getAvailablePort, getOpenRouterEndpoints } = require('../server');

test('uses the supported OpenRouter API endpoint', () => {
  const endpoints = getOpenRouterEndpoints();
  assert.deepEqual(endpoints, [
    'https://openrouter.ai/api/v1/chat/completions',
    'https://openrouter.ai/v1/chat/completions'
  ]);
});

test('falls back to the next free port when the requested port is busy', async () => {
  const blocker = net.createServer();
  await new Promise((resolve) => blocker.listen(3101, '127.0.0.1', resolve));

  try {
    const port = await getAvailablePort(3101, 3);
    assert.equal(port, 3102);
  } finally {
    await new Promise((resolve, reject) => blocker.close((err) => (err ? reject(err) : resolve())));
  }
});
