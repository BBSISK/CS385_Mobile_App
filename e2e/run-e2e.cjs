/* global __dirname */
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const expoCli = path.join(root, 'node_modules', 'expo', 'bin', 'cli');
const playwrightCli = path.join(root, 'node_modules', 'playwright', 'cli.js');

function unusedPort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

let expo;

function stopServer() {
  if (!expo || expo.killed) return;
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/pid', String(expo.pid), '/t', '/f'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    killer.unref();
  } else {
    expo.kill('SIGTERM');
  }
  expo.unref();
}

function waitForServer(url, deadline = Date.now() + 120_000) {
  return new Promise((resolve, reject) => {
    const check = () => {
      if (Date.now() > deadline) {
        reject(new Error(`Expo Web server did not start at ${url}`));
        return;
      }
      const request = http.get(url, (response) => {
        response.resume();
        resolve();
      });
      request.on('error', () => setTimeout(check, 500));
      request.setTimeout(1_000, () => request.destroy());
    };
    check();
  });
}

async function main() {
  const port = await unusedPort();
  const url = `http://127.0.0.1:${port}`;
  expo = spawn(process.execPath, [expoCli, 'start', '--web', '--port', String(port)], {
    cwd: root,
    // This explicit process environment wins over the developer's .env.local without editing it.
    env: { ...process.env, EXPO_PUBLIC_BACKEND: 'mock', E2E_BASE_URL: url },
    stdio: 'inherit',
  });

  try {
    await waitForServer(url);
    const result = await new Promise((resolve) => {
      const tests = spawn(
        process.execPath,
        [playwrightCli, 'test', '--config=e2e/playwright.config.ts'],
        {
          cwd: root,
          env: { ...process.env, E2E_BASE_URL: url },
          stdio: 'inherit',
        },
      );
      tests.on('exit', (code, signal) => resolve(code ?? (signal ? 1 : 0)));
    });
    process.exitCode = result;
  } finally {
    stopServer();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
  stopServer();
});
