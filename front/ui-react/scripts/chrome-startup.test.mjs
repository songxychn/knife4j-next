import { expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { spawn } from 'node:child_process';
import {
  buildChromeLaunchOptions,
  createChromeProcessStopper,
  DEFAULT_CHROME_STARTUP_TIMEOUT_MS,
  launchChromeWithRetry,
  resolveChromeStartupTimeoutMs,
  waitForChromeDevTools,
} from './chrome-startup.mjs';

function fakeChild() {
  return Object.assign(new EventEmitter(), {
    stderr: new PassThrough(),
    pid: 1054,
    exitCode: null,
    signalCode: null,
  });
}

function expectClean(child) {
  expect(child.stderr.listenerCount('data')).toBe(0);
  expect(child.listenerCount('error')).toBe(0);
  expect(child.listenerCount('close')).toBe(0);
}

test('timeout retains bounded stderr and startup context', async () => {
  const child = fakeChild();
  const failure = waitForChromeDevTools(child, { executable: '/fake/chrome', timeoutMs: 20 }).catch((e) => e);
  child.stderr.write('discarded-prefix' + 'x'.repeat(10000));
  child.stderr.write('\nSTARTUP_DIAGNOSTIC_1054: stalled before DevTools\n');
  const error = await failure;
  expect(error.message).toBe('Chrome did not expose DevTools');
  expect(error.chromeStartup).toMatchObject({
    reason: 'timeout',
    executable: '/fake/chrome',
    pid: 1054,
    timeoutMs: 20,
    exitCode: null,
    signal: null,
    runtime: { bun: process.versions.bun, platform: process.platform, arch: process.arch },
  });
  expect(error.chromeStartup.elapsedMs).toBeGreaterThanOrEqual(0);
  expect(error.chromeStartup.stderrTail).toContain('STARTUP_DIAGNOSTIC_1054');
  expect(error.chromeStartup.stderrTail).not.toContain('discarded-prefix');
  expect(Buffer.byteLength(error.chromeStartup.stderrTail)).toBeLessThanOrEqual(8192);
  expectClean(child);
});

test('empty stderr is explicit on timeout', async () => {
  const child = fakeChild();
  const error = await waitForChromeDevTools(child, { timeoutMs: 5 }).catch((e) => e);
  expect(error.chromeStartup.stderrTail).toBe('');
  expectClean(child);
});

test('waits for a complete DevTools URL split across pipe chunks', async () => {
  const child = fakeChild();
  let settled = false;
  const ready = waitForChromeDevTools(child).then((url) => {
    settled = true;
    return url;
  });
  child.stderr.write('startup noise\nDevTools listening on ws://127.0.0.1:9222/devtools/brow');
  await Promise.resolve();
  expect(settled).toBe(false);
  child.stderr.write('ser/complete-id\r\n');
  expect(await ready).toBe('ws://127.0.0.1:9222/devtools/browser/complete-id');
  expectClean(child);
  child.stderr.write('later Chrome output');
  child.emit('close', 0, null);
});

test('recognizes readiness before a large diagnostic tail in the same chunk', async () => {
  const child = fakeChild();
  const ready = waitForChromeDevTools(child);
  child.stderr.write('DevTools listening on ws://127.0.0.1:9222/devtools/browser/id\n' + 'x'.repeat(20000));
  expect(await ready).toBe('ws://127.0.0.1:9222/devtools/browser/id');
  expectClean(child);
});

test('early exit includes stderr arriving after exit and before close', async () => {
  const child = fakeChild();
  const failure = waitForChromeDevTools(child).catch((e) => e);
  child.exitCode = 23;
  child.emit('exit', 23, null);
  child.stderr.write('final Chrome diagnostic');
  child.emit('close', 23, null);
  const error = await failure;
  expect(error.chromeStartup).toMatchObject({
    reason: 'closed',
    exitCode: 23,
    signal: null,
    stderrTail: 'final Chrome diagnostic',
  });
  expectClean(child);
});

test('signal exit is distinguished from a numeric exit', async () => {
  const child = fakeChild();
  const failure = waitForChromeDevTools(child).catch((e) => e);
  child.signalCode = 'SIGTERM';
  child.emit('close', null, 'SIGTERM');
  expect((await failure).chromeStartup).toMatchObject({ reason: 'closed', exitCode: null, signal: 'SIGTERM' });
  expectClean(child);
});

test('spawn error includes executable and original error', async () => {
  const child = spawn('/nonexistent/knife4j-1054-chrome', [], { stdio: ['ignore', 'ignore', 'pipe'] });
  const closed = new Promise((resolve) => child.once('close', resolve));
  const error = await waitForChromeDevTools(child, { executable: '/nonexistent/knife4j-1054-chrome' }).catch((e) => e);
  expect(error.message).toContain('ENOENT');
  expect(error.chromeStartup).toMatchObject({
    reason: 'spawn-error',
    executable: '/nonexistent/knife4j-1054-chrome',
    pid: null,
  });
  await closed;
  expectClean(child);
});

test('actual subprocess preserves final stderr on nonzero exit', async () => {
  const child = spawn(process.execPath, ['-e', "process.stderr.write('real startup failure'); process.exitCode=17"], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const error = await waitForChromeDevTools(child, { executable: process.execPath }).catch((e) => e);
  expect(error.chromeStartup).toMatchObject({ reason: 'closed', exitCode: 17, stderrTail: 'real startup failure' });
  expectClean(child);
});

test('buildChromeLaunchOptions applies lean CI headless flags, ignores stdout, and strips malformed Linux D-Bus address', () => {
  const originalLinuxEnv = { PATH: '/usr/bin', DBUS_SESSION_BUS_ADDRESS: 'disabled:' };
  const linux = buildChromeLaunchOptions({
    userDataDir: '/tmp/profile-1',
    platform: 'linux',
    env: originalLinuxEnv,
  });
  expect(linux.args).toContain('--headless=new');
  expect(linux.args).toContain('--password-store=basic');
  expect(linux.args).toContain('--use-mock-keychain');
  expect(linux.args).toContain('--disable-dev-shm-usage');
  expect(linux.args).toContain('--disable-sync');
  expect(linux.args).toContain('--user-data-dir=/tmp/profile-1');
  expect(linux.spawnOptions.stdio).toEqual(['ignore', 'ignore', 'pipe']);
  expect(linux.spawnOptions.env.DBUS_SESSION_BUS_ADDRESS).toBeUndefined();
  expect(originalLinuxEnv.DBUS_SESSION_BUS_ADDRESS).toBe('disabled:');

  const linuxValidDbus = buildChromeLaunchOptions({
    userDataDir: '/tmp/profile-2',
    platform: 'linux',
    env: { DBUS_SESSION_BUS_ADDRESS: 'unix:path=/run/user/1000/bus' },
  });
  expect(linuxValidDbus.spawnOptions.env.DBUS_SESSION_BUS_ADDRESS).toBe('unix:path=/run/user/1000/bus');

  const mac = buildChromeLaunchOptions({
    userDataDir: '/tmp/profile-mac',
    platform: 'darwin',
    env: { DBUS_SESSION_BUS_ADDRESS: 'disabled:' },
  });
  expect(mac.args).not.toContain('--disable-dev-shm-usage');
  expect(mac.spawnOptions.env.DBUS_SESSION_BUS_ADDRESS).toBe('disabled:');
});

test('resolveChromeStartupTimeoutMs defaults to 30s and validates env overrides', () => {
  expect(DEFAULT_CHROME_STARTUP_TIMEOUT_MS).toBe(30000);
  expect(resolveChromeStartupTimeoutMs({})).toBe(30000);
  expect(resolveChromeStartupTimeoutMs({ CHROME_STARTUP_TIMEOUT_MS: '45000' })).toBe(45000);
  expect(resolveChromeStartupTimeoutMs({ CHROME_STARTUP_TIMEOUT_MS: '0' })).toBe(30000);
  expect(resolveChromeStartupTimeoutMs({ CHROME_STARTUP_TIMEOUT_MS: '0.5' })).toBe(30000);
  expect(resolveChromeStartupTimeoutMs({ CHROME_STARTUP_TIMEOUT_MS: '-100' })).toBe(30000);
  expect(resolveChromeStartupTimeoutMs({ CHROME_STARTUP_TIMEOUT_MS: 'invalid' })).toBe(30000);
});

test('launchChromeWithRetry retries once on startup timeout, stops timed-out process, and preserves prior diagnostics', async () => {
  const attempts = [];
  const stoppedAttempts = [];
  const launched = await launchChromeWithRetry({
    executable: '/fake/chrome',
    timeoutMs: 25,
    maxAttempts: 2,
    launchAttempt(attempt) {
      attempts.push(attempt);
      const child = fakeChild();
      child.pid = 2000 + attempt;
      if (attempt === 1) {
        child.stderr.write('[dbus] cold start stalled');
      } else {
        setTimeout(() => {
          child.stderr.write('DevTools listening on ws://127.0.0.1:9222/devtools/browser/retry-ok\n');
        }, 5);
      }
      return {
        child,
        stop: async () => {
          stoppedAttempts.push(attempt);
        },
      };
    },
  });

  expect(attempts).toEqual([1, 2]);
  expect(stoppedAttempts).toEqual([1]);
  expect(launched.browserUrl).toBe('ws://127.0.0.1:9222/devtools/browser/retry-ok');
  expect(launched.startup.attempts).toBe(2);
  expect(launched.startup.previousAttempts).toHaveLength(1);
  expect(launched.startup.previousAttempts[0]).toMatchObject({
    attempt: 1,
    reason: 'timeout',
    pid: 2001,
    stderrTail: '[dbus] cold start stalled',
  });
});

test('launchChromeWithRetry does not retry non-timeout startup failures such as early crash', async () => {
  const attempts = [];
  const stoppedAttempts = [];
  const error = await launchChromeWithRetry({
    executable: '/fake/chrome',
    timeoutMs: 100,
    maxAttempts: 2,
    launchAttempt(attempt) {
      attempts.push(attempt);
      const child = fakeChild();
      setTimeout(() => {
        child.exitCode = 1;
        child.stderr.write('fatal crash');
        child.emit('close', 1, null);
      }, 5);
      return {
        child,
        stop: async () => {
          stoppedAttempts.push(attempt);
        },
      };
    },
  }).catch((e) => e);

  expect(attempts).toEqual([1]);
  expect(stoppedAttempts).toEqual([1]);
  expect(error.chromeStartup).toMatchObject({
    attempt: 1,
    maxAttempts: 2,
    reason: 'closed',
    exitCode: 1,
    stderrTail: 'fatal crash',
  });
  expect(error.chromeStartup.previousAttempts).toBeUndefined();
});

test('launchChromeWithRetry reports every attempt when all retries time out', async () => {
  const attempts = [];
  const stoppedAttempts = [];
  const error = await launchChromeWithRetry({
    executable: '/fake/chrome',
    timeoutMs: 15,
    maxAttempts: 2,
    launchAttempt(attempt) {
      attempts.push(attempt);
      const child = fakeChild();
      child.pid = 3000 + attempt;
      child.stderr.write(`stalled-${attempt}`);
      return {
        child,
        stop: async () => {
          stoppedAttempts.push(attempt);
        },
      };
    },
  }).catch((e) => e);

  expect(attempts).toEqual([1, 2]);
  expect(stoppedAttempts).toEqual([1, 2]);
  expect(error.message).toBe('Chrome did not expose DevTools');
  expect(error.chromeStartup).toMatchObject({
    attempt: 2,
    maxAttempts: 2,
    reason: 'timeout',
    pid: 3002,
    stderrTail: 'stalled-2',
  });
  expect(error.chromeStartup.previousAttempts).toHaveLength(1);
  expect(error.chromeStartup.previousAttempts[0]).toMatchObject({
    attempt: 1,
    reason: 'timeout',
    pid: 3001,
    stderrTail: 'stalled-1',
  });
});

test('launchChromeWithRetry does not retry spawn errors', async () => {
  const attempts = [];
  const error = await launchChromeWithRetry({
    executable: '/nonexistent/knife4j-1054-chrome',
    timeoutMs: 100,
    maxAttempts: 2,
    launchAttempt(attempt) {
      attempts.push(attempt);
      const child = spawn('/nonexistent/knife4j-1054-chrome', [], { stdio: ['ignore', 'ignore', 'pipe'] });
      return { child, stop: createChromeProcessStopper(child, { teardownTimeoutMs: 200 }) };
    },
  }).catch((e) => e);

  expect(attempts).toEqual([1]);
  expect(error.chromeStartup).toMatchObject({
    attempt: 1,
    maxAttempts: 2,
    reason: 'spawn-error',
    pid: null,
  });
  expect(error.chromeStartup.previousAttempts).toBeUndefined();
});

test('createChromeProcessStopper resolves promptly even when a descendant still holds stderr open', async () => {
  const child = spawn('/bin/sh', ['-c', 'sleep 2 & wait'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const stop = createChromeProcessStopper(child, { teardownTimeoutMs: 1000 });
  await new Promise((resolve) => setTimeout(resolve, 40));
  const started = Date.now();
  await stop();
  const elapsedMs = Date.now() - started;
  expect(elapsedMs).toBeLessThan(500);
  // Idempotent second call resolves immediately.
  await stop();
});
