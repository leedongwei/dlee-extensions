# AGENTS.md

How to work on Reddit Stealth. The README covers what it does for users, and the [root AGENTS.md](../../AGENTS.md) has the rules shared by all extensions, including commits and versioning. Paths and commands here are relative to this folder.

## The codebase in one minute

A Manifest V3 Chrome extension with **no build step and no dependencies**. Every `.js` file at the top of this folder is a plain browser script, loaded as is.

| File | Role |
|---|---|
| `prehide.css` | Keeps the page invisible until `content.js` has read the saved names |
| `shadow-hook.js` | Runs in the page's own world and announces shadow roots attached to elements already on the page |
| `mask.js` | Parses names, matches them and masks a DOM tree. Shared by `content.js` and the popup |
| `content.js` | Watches the page, finds the logged-in account, reacts to changes of the saved names |
| `popup.*` | Edits the saved names (`names` in `chrome.storage.local`) |

- **Match the name, not Reddit's markup.** Masking goes by text, so it survives redesigns. The only selector is the old design's top bar, used to find the name early; `/api/me.json` is the general way.
- **Never mask what the user edits** (`SKIPPED` in `mask.js`): it would end up in what they post.
- **Don't change links.** Only displayed text and attributes are masked, so navigation and Reddit's own scripts keep working.
- **Keep masking synchronous in the MutationObserver callback.** It runs before the browser paints; any delay lets the name flash up.

Reddit refuses logged-out scripted requests, so the test pages are hand-written stand-ins. Check changes to detection on the real site while logged in.

## Tests

| File | What it covers |
|---|---|
| `mask.test.mjs` | Parsing and matching names |
| `chrome.test.mjs` | Detection, masking and the popup, in headless Chrome |
| `fixtures/chrome.mjs` | Starts Chrome with the extension and answers every page request locally |
| `fixtures/pages.mjs` | The stand-in Reddit pages |

- `chrome.test.mjs` is skipped if Chrome isn't found. Set `CHROME_PATH` if it's in an unusual place.
- The tests share one Chrome, so each starts by setting the saved names through the popup.
- Prove a new test can fail: break the code it protects, watch it fail, then restore the code.
