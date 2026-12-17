# Deploy notes

How Tamyiz is published, and how to be sure a change is actually live.

## Hosting

- Repo `github.com/Minahany/tamyiz`, GitHub Pages from the `main` branch, folder `/` (root). No build step and no CI: what is committed is what is served.
- Live site: https://minahany.github.io/tamyiz/
- Pages takes roughly 30 to 60 seconds to rebuild after a commit.
- `index.html` loads eight scripts and one stylesheet; the header and footer text sit in `index.html` itself.

## Cache busting

- Every asset URL in `index.html` carries `?v=N` (`css/style.css?v=N`, `js/*.js?v=N`). GitHub Pages caches assets for about ten minutes, so a changed file under the same `?v=` can still serve the old bytes to a device that already has it.
- On any change to `css/` or `js/`, bump `N` everywhere in `index.html` (nine places today) and upload `index.html` in the same batch. Devices pick the new files up on their next load.

## Uploading through the browser

The repo is edited through the GitHub web UI; there is no local push.

1. Open `https://github.com/Minahany/tamyiz/upload/main/<dir>` (for example `.../upload/main/js`, or `.../upload/main/` for root files).
2. Set the file or files on the "Choose your files" input, wait until the page lists the staged file names, then commit with "Commit changes".
3. A commit can silently not happen, so always verify afterwards (below).

Two traps:

- **The rename trap.** GitHub renames a re-upload of a file name it has already seen in the same browser session, so a second `screens.js` arrives as `screens (2).js` instead of replacing the file. The commit then adds a new file and leaves the old one in place. Upload from a fresh browser session (a new browser process for that config) and the file is replaced normally. For deleting a file: open `/delete/main/<path>`, click "Commit changes...", then click "Commit changes" in the dialog that opens.
- **The guard.** Any upload script should read the staged file names back before committing and abort if one contains `(`. That single check has caught the rename trap more than once.

## Verifying an upload

- Compare live bytes with the local file, not the commit message:
  `curl -s "https://minahany.github.io/tamyiz/js/screens.js?v=26" | md5sum` against `md5sum js/screens.js`. They must match.
- `https://raw.githubusercontent.com/Minahany/tamyiz/main/js/screens.js` serves the committed bytes immediately, before Pages rebuilds. Use it to tell "the commit did not land" apart from "Pages has not rebuilt yet".
- A commit visible at `https://api.github.com/repos/Minahany/tamyiz/commits` but not in the live bytes means the Pages build is still running. Wait and check again.

## Checking for 404s

Every asset the page references must return 200 after a deploy:

```bash
BASE=https://minahany.github.io/tamyiz
curl -s $BASE/index.html | grep -oE '(src|href)="[^"]+"' | sed 's/.*="//;s/"//' | grep -v '^#' | sort -u |
while read -r r; do echo "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$r") $r"; done
curl -s $BASE/assets/fonts/fonts.css | grep -oE "url\('[^']+'\)" | sed "s/url('//;s/')//" |
while read -r f; do echo "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/assets/fonts/$f") $f"; done
```

Also open the site with the browser console open: a missing font or script shows up as a failed request even when the page still looks fine.

## Before deploying

From the repo root:

- `node tests/diagnose-selftest.js` must end with `19/19 passed`. That is the engine contract: one case per mistake type, the honest "cannot name the type" cases, and the per-line style.
- Then check the pages themselves: both languages (the `ع` / `EN` button), both themes, at 390, 768 and 1440 wide, on every route (`#/`, `#/practice/<type>`, `#/file`, `#/exam`, `#/diagnosis/<id>`, `#/explain/<id>`). In English mode, search the rendered page for Arabic text other than the brand and the language button; any that appears is a missing key in `js/english.js`.
- Paste a few known problems through the Write screen, each three ways: a wrong line, a stopped solution, and a finished one. A wrong line must name one of the four types, a stopped one must say the solution is incomplete, and a finished one must say there is no mistake.

## Files

- `js/diagnose.js`: the engine (detectors, notes, the finished/not-finished test). No UI.
- `js/screens.js`: the markup for every screen. `js/lang.js`: the translator. `js/english.js`: the English copy, keyed by the Arabic text it replaces.
- `js/data.js`: the published taxonomy, examples and practice templates. `js/english-data.js` is its English twin.
- `tests/diagnose-selftest.js`: the engine self test. `data/problem-set.json` is the long-form reference for the type wording; the site does not load it.
