// The extension in a real Chrome, on stand-ins for Reddit's pages.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromePath, launch } from './fixtures/chrome.mjs';
import { newReddit, oldReddit } from './fixtures/pages.mjs';

const USER = 'Test_User-1';
let me; // What /api/me.json answers.
let chrome;

const options = { skip: chromePath ? false : 'Chrome not found; set CHROME_PATH' };

before(async () => {
  if (!chromePath) return;
  chrome = await launch((url) => {
    if (url.pathname === '/api/me.json') return { type: 'application/json', body: JSON.stringify(me) };
    const page = url.hostname === 'old.reddit.com' ? oldReddit : newReddit;
    return { type: 'text/html', body: page(USER) };
  });
});
after(() => chrome?.close());

// Saves names through the popup, as a user would. Returns the message it shows.
async function saveNames(text) {
  const popup = await chrome.open(`chrome-extension://${chrome.extensionId}/popup.html`);
  await popup.evaluate(`document.getElementById('names').value = ${JSON.stringify(text)};
    document.querySelector('button').click()`);
  await popup.waitFor(`document.getElementById('status').textContent`);
  const message = await popup.evaluate(`document.getElementById('status').textContent`);
  await popup.close();
  return message;
}

test('old design: finds the name in the top bar and hides it', options, async () => {
  await saveNames('');
  me = {};
  const page = await chrome.open('https://old.reddit.com/');
  await page.waitFor(`document.querySelector('.user a').textContent === '•••••'`);
  const got = await page.evaluate(`({
    title: document.title,
    author: document.querySelector('.author').textContent,
    tooltip: document.querySelector('.author').title,
    link: document.querySelector('.author').getAttribute('href'),
    other: document.querySelector('#other a').textContent,
    placeholder: document.getElementById('reply').placeholder,
    reply: document.getElementById('reply').value,
    editor: document.getElementById('editor').textContent,
    opacity: getComputedStyle(document.body).opacity,
  })`);
  assert.deepEqual(got, {
    title: 'overview for •••••',
    author: '•••••',
    tooltip: '•••••',
    link: `/user/${USER}`,
    other: `${USER}-fan`,
    placeholder: 'Reply as •••••',
    reply: `I am ${USER}`,
    editor: `I am ${USER}`,
    opacity: '1',
  });
  await page.close();
});

test('new design: asks Reddit for the name, saves it, and hides it in shadow roots', options, async () => {
  await saveNames('');
  me = { data: { name: USER } };
  const first = await chrome.open('https://www.reddit.com/');
  await first.waitFor(`document.title === 'u/•••••' && !allText().includes('${USER}')`);
  assert.match(await first.evaluate('allText()'), /u\/•••••/);
  assert.equal(await first.evaluate('lateRoot.textContent'), '•••••');
  await first.close();

  // The name is saved now, so it never reaches the screen, even if Reddit doesn't give it.
  me = {};
  const second = await chrome.open('https://www.reddit.com/');
  await second.waitFor(`lateRoot.textContent === '•••••'`);
  assert.equal(await second.evaluate(`document.querySelector('user-menu').shadowRoot.querySelector('img').alt`), 'u/••••• avatar');

  // Later changes, inside and outside shadow roots.
  await second.evaluate(`new Promise((resolve) => {
    const menu = document.querySelector('user-menu').shadowRoot;
    menu.querySelector('span').firstChild.data = 'Hi ${USER}';
    menu.querySelector('img').alt = '${USER}';
    const added = document.createElement('p');
    added.attachShadow({ mode: 'open' }).innerHTML = '<u>${USER}</u>';
    document.body.append(added, '${USER}');
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  })`);
  assert.equal(await second.evaluate('framesWithName'), 0);
  assert.equal(await second.evaluate(`document.querySelector('user-menu').shadowRoot.querySelector('img').alt`), '•••••');
  await second.close();
});

test('popup: saved names apply to open pages', options, async () => {
  await saveNames('');
  me = {};
  const page = await chrome.open('https://www.reddit.com/');
  assert.match(await page.evaluate('allText()'), new RegExp(USER));
  assert.match(await saveNames('no.dots'), /Not a username/);
  assert.equal(await saveNames(`u/${USER.toLowerCase()}`), 'Saved');
  await page.waitFor(`!allText().includes('${USER}')`);
  await page.close();
});
