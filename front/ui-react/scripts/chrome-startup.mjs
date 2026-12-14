const stderrLimit = 8192;
export const DEFAULT_CHROME_STARTUP_TIMEOUT_MS = 30000;
export const DEFAULT_CHROME_STARTUP_MAX_ATTEMPTS = 2;

export function resolveChromeStartupTimeoutMs(env = process.env) {
  const raw = env?.CHROME_STARTUP_TIMEOUT_MS;
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return DEFAULT_CHROME_STARTUP_TIMEOUT_MS;
  }
  const parsed = Number(raw);
  const floored = Math.floor(parsed);
  if (!Number.isFinite(parsed) || floored <= 0) {
    return DEFAULT_CHROME_STARTUP_TIMEOUT_MS;
  }
  return floored;
}

/**
 * Build lean headless Chrome launch arguments and sanitized process options
 * for loopback-only CI acceptance runs.
 */
export function buildChromeLaunchOptions({ userDataDir, platform = process.platform, env = process.env }) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-sync',
    '--disable-breakpad',
    '--disable-background-timer-throttling',
    '--disable-features=MediaRouter,OptimizationHints,Translate',
    '--mute-audio',
    '--password-store=basic',
    '--use-mock-keychain',
    ...(platform === 'linux' ? ['--disable-dev-shm-usage'] : []),
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];

  const childEnv = { ...env };
  if (platform === 'linux') {
    // Strip malformed D-Bus session addresses (e.g. "disabled:" or non-unix/tcp schemes)
    // that trigger repeated dbus/bus.cc parse errors on headless CI runners.
    const dbusAddress = childEnv.DBUS_SESSION_BUS_ADDRESS;
    if (typeof dbusAddress === 'string' && dbusAddress.length > 0 && !/^(unix|tcp):/.test(dbusAddress)) {
      delete childEnv.DBUS_SESSION_BUS_ADDRESS;
    }
  }

  return {
    args,
    spawnOptions: {
      // Only stderr carries DevTools readiness diagnostics; never leave an unread stdout pipe.
      stdio: ['ignore', 'ignore', 'pipe'],
      env: childEnv,
    },
  };
}

// Only the startup handshake lives here; the caller owns and stops the process.
export function waitForChromeDevTools(child, { executable, timeoutMs = DEFAULT_CHROME_STARTUP_TIMEOUT_MS } = {}) {
  const started = Date.now();
  let stderr = Buffer.alloc(0);
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      child.stderr.off('data', onData);
      child.off('error', onError);
      child.off('close', onClose);
      // Continue draining Chrome's pipe after the handshake without retaining it.
      child.stderr.resume();
    };
    const fail = (reason, message) => {
      const chromeStartup = {
        reason,
        executable,
        pid: child.pid ?? null,
        runtime: { bun: process.versions.bun ?? null, platform: process.platform, arch: process.arch },
        elapsedMs: Date.now() - started,
        timeoutMs,
        exitCode: child.exitCode ?? null,
        signal: child.signalCode ?? null,
        stderrTail: stderr.toString('utf8'),
      };
      cleanup();
      const error = new Error(message);
      error.chromeStartup = chromeStartup;
      reject(error);
    };
    const onData = (data) => {
      const chunk = Buffer.from(data);
      const output = stderr.toString('utf8') + chunk.toString('utf8');
      stderr = Buffer.concat([stderr, chunk.subarray(-stderrLimit)]).subarray(-stderrLimit);
      // Wait for a complete line: pipe chunks can split the WebSocket URL.
      const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)\r?\n/);
      if (match) {
        cleanup();
        resolve(match[1]);
      }
    };
    const onError = (error) => fail('spawn-error', `Chrome could not start: ${error.message}`);
    // close follows stdio drainage, unlike exit, so the final stderr is included.
    const onClose = (code, signal) => fail('closed', `Chrome exited before DevTools was ready (${code}, ${signal})`);
    const timeout = setTimeout(() => fail('timeout', 'Chrome did not expose DevTools'), timeoutMs);
    child.stderr.on('data', onData);
    child.once('error', onError);
    child.once('close', onClose);
  });
}

/**
 * Create an idempotent, bounded teardown helper for a spawned Chrome process.
 * Destroying stderr after SIGKILL prevents `close` from hanging when a helper
 * descendant (e.g. crashpad or zygote) still holds an inherited stderr fd.
 */
export function createChromeProcessStopper(child, { teardownTimeoutMs = 5000 } = {}) {
  let closed = false;
  const stopped = new Promise((resolve) => {
    const finish = () => {
      if (closed) return;
      closed = true;
      resolve();
    };
    child.once('close', finish);
    child.once('error', () => {
      if (child.pid === undefined) finish();
    });
  });

  let stopPromise = null;
  return () => {
    if (stopPromise) return stopPromise;
    stopPromise = (async () => {
      if (!closed) {
        if (child.exitCode === null && child.signalCode === null) {
          try {
            child.kill('SIGKILL');
          } catch {
            // Process may already have exited between check and kill.
          }
        }
        // Only destroy stderr during explicit teardown, never before waitForChromeDevTools settles.
        child.stderr?.destroy();
      }
      if (closed) return;
      let timer;
      await Promise.race([
        stopped,
        new Promise((resolve) => {
          timer = setTimeout(resolve, teardownTimeoutMs);
          timer.unref?.();
        }),
      ]);
      clearTimeout(timer);
    })();
    return stopPromise;
  };
}

/**
 * Launch Chrome and retry strictly on cold-start DevTools handshake timeouts.
 * Process crashes, spawn errors, and post-handshake acceptance assertions are never retried.
 */
export async function launchChromeWithRetry({
  executable,
  timeoutMs = DEFAULT_CHROME_STARTUP_TIMEOUT_MS,
  maxAttempts = DEFAULT_CHROME_STARTUP_MAX_ATTEMPTS,
  launchAttempt,
}) {
  const attempts = Math.max(1, Math.floor(maxAttempts));
  const previousAttempts = [];

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const started = Date.now();
    const { child, stop } = launchAttempt(attempt);
    try {
      const browserUrl = await waitForChromeDevTools(child, { executable, timeoutMs });
      return {
        child,
        stop,
        browserUrl,
        startup: {
          attempts: attempt,
          elapsedMs: Date.now() - started,
          ...(previousAttempts.length > 0 ? { previousAttempts } : {}),
        },
      };
    } catch (error) {
      await stop();
      const isRetryableTimeout = error?.chromeStartup?.reason === 'timeout' && attempt < attempts;
      if (isRetryableTimeout) {
        previousAttempts.push({
          attempt,
          ...error.chromeStartup,
        });
        continue;
      }
      if (error?.chromeStartup) {
        error.chromeStartup = {
          attempt,
          maxAttempts: attempts,
          ...error.chromeStartup,
          ...(previousAttempts.length > 0 ? { previousAttempts } : {}),
        };
      }
      throw error;
    }
  }
  throw new Error('Chrome startup exhausted without result');
}
