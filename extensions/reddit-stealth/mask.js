// Finding usernames in text and replacing them. Shared by content.js and the popup.

const MASK = '•••••'; // Same length for every name, so it gives nothing away.

// Attributes the browser shows to the user (tooltips, missing images, empty inputs).
const MASKED_ATTRIBUTES = ['title', 'alt', 'placeholder'];

// Text in here is either not displayed or belongs to the user: masking what they
// type or edit would end up in what they post.
const SKIPPED = 'script, style, textarea, [contenteditable]:not([contenteditable="false"])';

// Reads names separated by spaces, commas or new lines. Accepts "u/name" and profile links.
function parseUsernames(text) {
  const names = [];
  const invalid = [];
  for (const entry of text.split(/[\s,]+/).filter(Boolean)) {
    const name = entry.replace(/^(https?:\/\/[^/]+)?\/?(u|user)\//i, '').replace(/[/?#].*$/, '');
    if (!/^[\w-]{3,20}$/.test(name)) invalid.push(entry);
    else if (!hasName(names, name)) names.push(name);
  }
  return { names, invalid };
}

function hasName(names, name) {
  return names.some((n) => n.toLowerCase() === name.toLowerCase());
}

// Matches whole usernames only: "dan" must not match in "danny" or "dan-smith".
// Names contain only letters, digits, "_" and "-", so they need no escaping.
function usernamePattern(names) {
  return names.length ? new RegExp(`(?<![\\w-])(?:${names.join('|')})(?![\\w-])`, 'gi') : null;
}

function maskText(text, pattern) {
  return text.replace(pattern, MASK);
}

function maskAttributes(element, pattern) {
  for (const name of MASKED_ATTRIBUTES) {
    const value = element.getAttribute(name);
    if (!value) continue;
    const masked = maskText(value, pattern);
    if (masked !== value) element.setAttribute(name, masked);
  }
}

// Masks everything under `root`, shadow roots included. Calls onShadowRoot for each of
// those, even without a pattern, so the caller can watch them.
function maskTree(root, pattern, onShadowRoot) {
  const parent = root.nodeType === Node.ELEMENT_NODE ? root : root.parentElement;
  const skipRoot = parent?.closest(SKIPPED);
  // A skipped element still has attributes of its own to mask.
  if (skipRoot && skipRoot !== root) return;

  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (node.nodeType === Node.TEXT_NODE) {
      if (!pattern) continue;
      const masked = maskText(node.data, pattern);
      if (masked !== node.data) node.data = masked; // Only write changes: each write is a mutation.
      continue;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (pattern) maskAttributes(node, pattern);
      if (node.matches(SKIPPED)) continue;
      if (node.shadowRoot) {
        onShadowRoot(node.shadowRoot);
        stack.push(node.shadowRoot);
      }
    }
    for (let child = node.firstChild; child; child = child.nextSibling) stack.push(child);
  }
}

if (typeof module !== 'undefined') {
  module.exports = { MASK, parseUsernames, hasName, usernamePattern, maskText };
}
