// Runs a headless Chrome with the extension loaded, controlled over the DevTools protocol.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const chromePath = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));

const extensionDir = fileURLToPath(new URL('../..', import.meta.url));

// `respond(url)` returns { type, body } for every request a page makes: nothing reaches the network.
export async function launch(respond) {
  const profile = mkdtempSync(join(tmpdir(), 'reddit-stealth-'));
  // Chrome only lets a pipe (not a port) load extensions.
  const chrome = spawn(chromePath, [
    '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const exited = new Promise((resolve) => chrome.once('exit', resolve));

  let lastId = 0;
  let buffer = '';
  const pending = new Map();
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    pending.set(++lastId, { resolve, reject });
    chrome.stdio[3].write(`${JSON.stringify({ id: lastId, method, params, sessionId })}\0`);
  });
  exited.then(() => {
    for (const { reject } of pending.values()) reject(new Error('Chrome exited'));
  });
  chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const { id, method, params, result, error, sessionId } of messages.map((m) => JSON.parse(m))) {
      if (id) {
        const call = pending.get(id);
        pending.delete(id);
        if (error) call.reject(new Error(error.message));
        else call.resolve(result);
      } else if (method === 'Fetch.requestPaused') {
        const { type, body } = respond(new URL(params.request.url));
        send('Fetch.fulfillRequest', {
          requestId: params.requestId,
          responseCode: 200,
          responseHeaders: [{ name: 'content-type', value: type }],
          body: Buffer.from(body).toString('base64'),
        }, sessionId).catch(() => {}); // The page may be gone by now.
      }
    }
  });

  const { id: extensionId } = await send('Extensions.loadUnpacked', { path: extensionDir });

  return {
    extensionId,
    async open(url) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      if (url.startsWith('http')) await send('Fetch.enable', {}, sessionId);
      const evaluate = async (expression) => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', {
          expression, awaitPromise: true, returnByValue: true,
        }, sessionId);
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      };
      const page = {
        evaluate,
        // Polls an expression in the page until it is true.
        async waitFor(expression) {
          for (let i = 0; i < 200; i++) {
            if (await evaluate(expression).catch(() => false)) return;
            await new Promise((resolve) => setTimeout(resolve, 25));
          }
          throw new Error(`Timed out waiting for ${expression}`);
        },
        screenshot: async () => (await send('Page.captureScreenshot', {}, sessionId)).data,
        close: () => send('Target.closeTarget', { targetId }),
      };
      await send('Page.navigate', { url }, sessionId);
      await page.waitFor(`location.href !== 'about:blank' && document.readyState === 'complete'`);
      return page;
    },
    async close() {
      chrome.kill();
      await exited;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
