// Hides the saved usernames on every Reddit page, and finds out who is logged in.
/* global MASKED_ATTRIBUTES, hasName, usernamePattern, maskAttributes, maskTree */

let names = [];
let pattern = null;

// Runs before the browser paints, so new content never shows the name first.
const observer = new MutationObserver((records) => {
  detectFromOldReddit();
  for (const { type, target, addedNodes } of records) {
    if (type === 'childList') for (const node of addedNodes) mask(node);
    else if (type === 'characterData') mask(target);
    else if (pattern) maskAttributes(target, pattern);
  }
});

// Observing the same root again has no effect, so this needs no bookkeeping.
function watch(root) {
  observer.observe(root, {
    childList: true,
    characterData: true,
    subtree: true,
    attributeFilter: MASKED_ATTRIBUTES,
  });
}

function mask(node) {
  maskTree(node, pattern, watch);
}

function setNames(next) {
  names = next;
  pattern = usernamePattern(names);
  mask(document);
}

// Adds the logged-in account to the saved names. Accounts used earlier stay hidden too.
function addDetected(name) {
  if (hasName(names, name)) return;
  setNames([...names, name]);
  // Don't leave a trace of an Incognito account in the regular profile.
  if (!chrome.extension.inIncognitoContext) chrome.storage.local.set({ names }).catch(() => {});
}

// The old design has the name in the top bar, which is there before the request below returns.
function detectFromOldReddit() {
  const link = document.querySelector('#header-bottom-right .user > a[href*="/user/"]');
  const name = link?.getAttribute('href').match(/\/user\/([\w-]+)/)?.[1];
  if (name) addDetected(name);
}

async function detectFromApi() {
  try {
    const res = await fetch('/api/me.json', { signal: AbortSignal.timeout(10_000) });
    const name = (await res.json()).data?.name;
    if (name) addDetected(name);
  } catch {
    // Logged out, offline or refused. The saved names still apply.
  }
}

async function start() {
  // The shadow root itself isn't in the event, but the element it belongs to is.
  document.addEventListener('reddit-stealth:shadow', (event) => {
    const root = event.composedPath()[0].shadowRoot;
    if (!root) return;
    watch(root);
    mask(root);
  }, true);

  try {
    const saved = await chrome.storage.local.get({ names: [] });
    watch(document);
    setNames(saved.names);
    detectFromOldReddit();
  } finally {
    document.documentElement.setAttribute('data-reddit-stealth-ready', '');
  }

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.names) setNames(changes.names.newValue ?? []);
  });
  if (window === window.top) detectFromApi();
}

start();
