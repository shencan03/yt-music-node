# Syncing with upstream

yt-music-node ports [sigma67/ytmusicapi](https://github.com/sigma67/ytmusicapi). Most upstream commits are parser fixes for YouTube layout changes, and they port easily because the module layout is one-to-one: `ytmusicapi/parsers/albums.py` → `src/parsers/albums.ts`, `ytmusicapi/mixins/browsing.py` → `src/endpoints/browsing.ts`.

## Sync points

Each module records the upstream commit it was last synced from. To port upstream fixes, diff the upstream module from that commit to `main`:

```sh
git -C ../ytmusicapi diff 7ae8f3f..main -- ytmusicapi/parsers/albums.py
```

| Node module | Upstream source | Synced at |
|---|---|---|
| `src/constants.ts` | `ytmusicapi/constants.py` | `7ae8f3f` |
| `src/nav.ts` | `ytmusicapi/navigation.py` | `7ae8f3f` |
| `src/continuations.ts` | `ytmusicapi/continuations.py` | `7ae8f3f` |
| `src/context.ts`, `src/client.ts`, `src/http.ts` | `ytmusicapi/ytmusic.py`, `ytmusicapi/helpers.py` | `7ae8f3f` |
| `src/errors.ts` | `ytmusicapi/exceptions.py` | `7ae8f3f` |
| `src/auth/index.ts` | `ytmusicapi/auth/auth_parse.py` | `7ae8f3f` |
| `src/auth/browser.ts` | `ytmusicapi/auth/browser.py`, `ytmusicapi/helpers.py` (SAPISID) | `7ae8f3f` |
| `src/cli.ts` | `ytmusicapi/setup.py` | `7ae8f3f` |
| `src/parsers/py.ts` | – (Python semantics helpers) | – |
| `src/parsers/utils.ts` | `ytmusicapi/parsers/_utils.py`, `ytmusicapi/helpers.py` | `7ae8f3f` |
| `src/parsers/songs.ts` | `ytmusicapi/parsers/songs.py` | `7ae8f3f` |
| `src/parsers/albums.ts` | `ytmusicapi/parsers/albums.py` | `7ae8f3f` |
| `src/parsers/browsing.ts` | `ytmusicapi/parsers/browsing.py` | `7ae8f3f` |
| `src/parsers/explore.ts` | `ytmusicapi/parsers/explore.py` | `7ae8f3f` |
| `src/parsers/i18n.ts` | `ytmusicapi/parsers/i18n.py` | `7ae8f3f` |
| `src/parsers/library.ts` | `ytmusicapi/parsers/library.py` | `7ae8f3f` |
| `src/parsers/playlists.ts` | `ytmusicapi/parsers/playlists.py` | `7ae8f3f` |
| `src/parsers/podcasts.ts` | `ytmusicapi/parsers/podcasts.py` | `7ae8f3f` |
| `src/parsers/search.ts` | `ytmusicapi/parsers/search.py` | `7ae8f3f` |
| `src/parsers/uploads.ts` | `ytmusicapi/parsers/uploads.py` | `7ae8f3f` |
| `src/parsers/watch.ts` | `ytmusicapi/parsers/watch.py` | `7ae8f3f` |
| `src/endpoints/browsing.ts` | `ytmusicapi/mixins/browsing.py` | `7ae8f3f` |
| `src/endpoints/explore.ts` | `ytmusicapi/mixins/explore.py`, `ytmusicapi/mixins/charts.py` | `7ae8f3f` |
| `src/endpoints/library.ts` | `ytmusicapi/mixins/library.py`, `ytmusicapi/mixins/_utils.py` | `7ae8f3f` |
| `src/endpoints/playlists.ts` | `ytmusicapi/mixins/playlists.py` | `7ae8f3f` |
| `src/endpoints/podcasts.ts` | `ytmusicapi/mixins/podcasts.py` | `7ae8f3f` |
| `src/endpoints/search.ts` | `ytmusicapi/mixins/search.py` | `7ae8f3f` |
| `src/endpoints/uploads.ts` | `ytmusicapi/mixins/uploads.py` | `7ae8f3f` |
| `src/endpoints/watch.ts` | `ytmusicapi/mixins/watch.py` | `7ae8f3f` |
| `src/types/results.ts` | return-value docstrings of the mixins | `7ae8f3f` |
| `src/i18n/locales.ts` (generated) | `ytmusicapi/locales/*/LC_MESSAGES/base.po` (copied to `locales/`) | `7ae8f3f` |
| `test/fixtures/` | `tests/data/` | `7ae8f3f` |

After porting, update the commit in this table (and in `UPSTREAM.md` in the repository), copy any new upstream fixtures to `test/fixtures/`, and run `npm run check`.

## Porting rules

- **Translate, don't redesign.** Keep functions, names (camelCased) and control flow close to upstream, so the next diff is easy to apply.
- **Python semantics.** `if not x` is false for `[]` and `{}` in Python but not in JavaScript. `x in d` checks keys. `x[-1]` is the last item. Use the helpers in `src/parsers/py.ts` and `nav`'s negative indices.
- **`None` → `null`.** `nav(…, true)` returns `null` like `nav(…, none_if_absent=True)`.
- **Bugs.** If upstream has a bug, fix it here, add it to the bug list in `UPSTREAM.md` and to the [migration guide](/guide/migration#behavior-differences), and consider reporting it upstream.

## Locales

Upstream translates localized section titles with gettext. To refresh the translations, copy upstream's `ytmusicapi/locales/<lang>/LC_MESSAGES/base.po` files to `locales/<lang>.po`, then run:

```sh
npm run i18n
```

This regenerates `src/i18n/locales.ts`, so translations ship with the code and need no file access at runtime.
