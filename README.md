# dlee-extensions

My personal browser extensions. Each folder under `extensions/` is a separate extension with its own manifest, version, README and tests.

| Extension | Browsers | What it does |
|---|---|---|
| [Reddit Stealth](extensions/reddit-stealth/README.md) | Chrome | Hides your own username on Reddit, in the old and new designs |
| [Stream Grabber](extensions/stream-grabber/README.md) | Chrome | Finds HLS streams and MP4 files on a page and downloads them |

To install one, follow its README. For an extension without a build step, load its own folder (the one with `manifest.json`), not the root of this repo.

## Tests

```bash
npm test                      # every extension
npm test -w stream-grabber    # one extension
```

See `AGENTS.md` for how the repo is organised and how to add an extension.
