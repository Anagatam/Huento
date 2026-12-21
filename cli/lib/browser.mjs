/**
 * Zero-dependency Chromium DevTools Protocol client over --remote-debugging-pipe.
 * Uses fd 3/4 anonymous pipes — never opens a TCP debugging port on localhost.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CANDIDATES_MAC = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
];

const CANDIDATES_LINUX = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
  '/usr/bin/microsoft-edge'
];

const CANDIDATES_WIN = [
  path.join(process.env['PROGRAMFILES'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
  path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
  path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
  path.join(process.env['PROGRAMFILES'] || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe')
];

export function findBrowser() {
  const envPath = process.env.CHROME_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const list = process.platform === 'darwin'
    ? CANDIDATES_MAC
    : process.platform === 'win32'
      ? CANDIDATES_WIN
      : CANDIDATES_LINUX;

  for (const p of list) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export class CdpBrowser {
  constructor(proc, profileDir) {
    this.proc = proc;
    this.profileDir = profileDir;
    this.writePipe = proc.stdio[3];
    this.readPipe = proc.stdio[4];
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.buf = Buffer.alloc(0);
    this.closed = false;

    this.readPipe.on('data', (chunk) => this._onData(chunk));
    this.proc.on('exit', () => {
      for (const [, p] of this.pending) {
        p.reject(new Error('Browser process exited unexpectedly'));
      }
      this.pending.clear();
    });
  }

  static async launch({ executablePath = findBrowser(), timeoutMs = 30000 } = {}) {
    if (!executablePath) {
      throw new Error('No Chrome, Chromium, or Edge binary found. Install one or set CHROME_PATH.');
    }

    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'huento-chrome-'));
    const args = [
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-extensions',
      '--disable-component-update',
      '--disable-client-side-phishing-detection',
      '--disable-gpu',
      '--mute-audio',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      'about:blank'
    ];
    if (process.platform === 'linux' && (process.env.CI === 'true' || (typeof process.getuid === 'function' && process.getuid() === 0))) {
      args.unshift('--no-sandbox');
    }

    const proc = spawn(executablePath, args, {
      stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
      windowsHide: true
    });

    const browser = new CdpBrowser(proc, profileDir);
    // Verify pipe responds within timeout
    await Promise.race([
      browser.send('Browser.getVersion'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out waiting for Chrome pipe')), timeoutMs))
    ]).catch(async (err) => {
      await browser.close();
      throw err;
    });
    return browser;
  }

  _onData(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    let nul;
    while ((nul = this.buf.indexOf(0)) !== -1) {
      const slice = this.buf.subarray(0, nul);
      this.buf = this.buf.subarray(nul + 1);
      if (slice.length === 0) continue;
      let msg;
      try {
        msg = JSON.parse(slice.toString('utf8'));
      } catch {
        continue;
      }
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
          else entry.resolve(msg.result || {});
        }
      } else if (msg.method) {
        const key = `${msg.sessionId || ''}:${msg.method}`;
        const fns = this.listeners.get(key) || [];
        for (const fn of fns) fn(msg.params || {});
        const globalFns = this.listeners.get(`*:${msg.method}`) || [];
        for (const fn of globalFns) fn(msg.params || {}, msg.sessionId);
      }
    }
  }

  on(method, fn, sessionId = '') {
    const key = `${sessionId || ''}:${method}`;
    const list = this.listeners.get(key) || [];
    list.push(fn);
    this.listeners.set(key, list);
    return () => {
      const cur = this.listeners.get(key) || [];
      this.listeners.set(key, cur.filter((f) => f !== fn));
    };
  }

  send(method, params = {}, sessionId = undefined, timeoutMs = 20000) {
    if (this.closed) return Promise.reject(new Error('Browser is closed'));
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP command timed out: ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        method,
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });
      this.writePipe.write(JSON.stringify(payload) + '\0');
    });
  }

  async newPage() {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    await this.send('Page.enable', {}, sessionId);
    await this.send('Runtime.enable', {}, sessionId);
    await this.send('Network.enable', {}, sessionId);
    await this.send('Log.enable', {}, sessionId);
    await this.send('DOM.enable', {}, sessionId);
    return new CdpPage(this, targetId, sessionId);
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    try {
      this.writePipe?.write(JSON.stringify({ id: this.nextId++, method: 'Browser.close', params: {} }) + '\0');
    } catch { /* ignore */ }
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        try { this.proc.kill('SIGKILL'); } catch { /* gone */ }
        resolve();
      }, 2000);
      this.proc.once('exit', () => { clearTimeout(timer); resolve(); });
    });
    try {
      fs.rmSync(this.profileDir, { recursive: true, force: true });
    } catch { /* ignore */ }
  }
}

export class CdpPage {
  constructor(browser, targetId, sessionId) {
    this.browser = browser;
    this.targetId = targetId;
    this.sessionId = sessionId;
  }

  send(method, params = {}, timeoutMs = 20000) {
    return this.browser.send(method, params, this.sessionId, timeoutMs);
  }

  on(method, fn) {
    return this.browser.on(method, fn, this.sessionId);
  }

  async setViewport({ width = 1440, height = 900, deviceScaleFactor = 1, mobile = false } = {}) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile
    });
    await this.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  }

  async setReducedMotion(enabled = false) {
    await this.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: enabled ? 'reduce' : 'no-preference' }]
    });
  }

  async setDefaultFontSize(px = 16) {
    await this.send('Page.setFontSizes', {
      fontSizes: { standard: px, fixed: Math.max(12, Math.round(px * 0.85)) }
    });
  }

  async goto(url, { waitMs = 500, timeoutMs = 20000 } = {}) {
    let done = false;
    const loaded = new Promise((resolve) => {
      const off = this.on('Page.loadEventFired', () => {
        if (!done) { done = true; off(); resolve(); }
      });
      setTimeout(() => {
        if (!done) { done = true; off(); resolve(); }
      }, timeoutMs);
    });
    const nav = await this.send('Page.navigate', { url }, timeoutMs);
    if (nav.errorText) {
      throw new Error(`Navigation failed (${nav.errorText}): ${url}`);
    }
    await loaded;
    if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Evaluation failed');
    }
    return res.result?.value;
  }

  async screenshot({ format = 'jpeg', quality = 82 } = {}) {
    const params = { format };
    if (format === 'jpeg' || format === 'webp') params.quality = quality;
    const { data } = await this.send('Page.captureScreenshot', params, 25000);
    return Buffer.from(data, 'base64');
  }

  async close() {
    try {
      await this.browser.send('Target.closeTarget', { targetId: this.targetId }, undefined, 3000);
    } catch { /* ignore */ }
  }
}
