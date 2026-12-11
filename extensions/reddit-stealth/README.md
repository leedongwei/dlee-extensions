# Reddit Stealth (Chrome extension)

Replaces your own username with `•••••` everywhere on Reddit, so it doesn't show in screenshots, screen shares or to someone looking at your screen. Works on `old.reddit.com`, the new design and the other `reddit.com` subdomains.

## Install

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and pick this folder (`extensions/reddit-stealth`)

## Usage

Open Reddit while logged in. The extension finds your username and saves it. The name can show for a moment on that first page; after that it's hidden before the page appears.

Click the extension's icon to see or change the list of hidden usernames. Add names there yourself if yours wasn't found, or to hide other accounts. The account you're logged in to is always added back. To see your username again, turn the extension off in `chrome://extensions` and reload the page.

The name is hidden in page text, tab titles, tooltips, image descriptions and input hints. Only whole names are hidden: hiding `dan` leaves `danny` alone.

Your usernames are stored only in this Chrome profile. An account found in an Incognito window isn't saved.

## Limitations

- **The address bar and link previews still show it**, for example on your profile page or when you point at a link to it.
- Your avatar, karma and display name (if it differs from your username) stay visible. You can't add a display name that contains spaces.
- Text boxes and editors are left alone, so the mask can't end up in something you post.
- If your username is an ordinary word, that word is hidden in all text on Reddit.
- Other extensions that read your username from the page see the mask instead.

## Tests

From this folder:

```bash
npm test
```

See [AGENTS.md](AGENTS.md#tests) for what the tests cover.
