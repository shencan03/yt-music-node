# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-29

Synced with ytmusicapi commit `7ae8f3f` (2026-12-25).

### Added

- `getMoodsGenres(params)`: everything on a mood or genre page (songs, playlists, videos, albums), in
  rows like `getHome`.
- `editPlaylist` accepts the sort orders `"TITLE"`, `"ARTIST"` and `"ALBUM"`.
- `getHome` and `getSongRelated` return non-music audio tracks (such as sleep sounds).

### Fixed

- `getArtist` returned no songs when the page starts with a promotional carousel.
- `getSearchSuggestions` returned nothing for accounts that receive suggestions mixed with search
  results.
- `getMoodPlaylists` returned albums as playlists with an invalid `playlistId`. Only playlists are
  returned now.
- `getHome` and `getSongRelated` contained `null` for item types the parser doesn't know. These items
  are skipped.

## [0.1.2] - 2026-11-15

### Fixed

- On Node 22 and 24, every request failed with `Network error: fetch failed` (`UND_ERR_HEADERS_OVERFLOW`):
  music.youtube.com's homepage now sends more than Node's default 16 KB of response headers. The
  error now says so and names the workarounds (pass `visitorData`, or set
  `NODE_OPTIONS=--max-http-header-size=65536`), and is no longer retried. Node 26 is not affected.
- `getArtist` (and `getUser` and `getChannel`) threw `YTMusicNavigationError` when a page contained a
  carousel without a header, which YouTube now sometimes sends. Such carousels are skipped.

## [0.1.1] - 2026-11-10

### Fixed

- `yt-music-node browser` on macOS: pasting request headers into the terminal hung or cut off the
  `cookie` header, because macOS terminals limit a line to 1024 bytes. The CLI now reads a terminal
  in raw mode, which has no line limit. The pasted text is not echoed; a line count is shown instead.
  Ctrl-C cancels without writing a file.

### Changed

- Documentation restructured: one page per API method, new home page and introduction.

## [0.1.0] - 2026-11-10

First release: a TypeScript port of [ytmusicapi](https://github.com/sigma67/ytmusicapi),
synced from upstream commit `488dbf3` (see `UPSTREAM.md`).

### Added

- `YTMusic` client with all 62 public methods: search, browsing (artists, albums, songs,
  lyrics with timestamps), watch playlists, explore, charts, podcasts, library, playlists,
  uploads and history. Results are typed.
- Browser-header authentication (`YTMusic.fromAuthFile`), with brand account support via `user`.
- `yt-music-node` CLI: `browser` saves request headers, `verify` checks an auth file.
- Opt-in retries on 429, 5xx and network errors for read requests.
- Typed errors (`YTMusicServerError` with `status`, `statusText`, `reason`, `body`, `url`).
- ESM and CommonJS builds with type declarations, for Node.js 22 and later.
- Documentation site with an authentication guide and a guide to migrating from ytmusicapi.

### Fixed

- More than 30 upstream bugs. The
  [migration guide](https://shencan03.github.io/yt-music-node/guide/migration#behavior-differences)
  lists every behavior difference.

[0.2.0]: https://github.com/shencan03/yt-music-node/releases/tag/v0.2.0
[0.1.2]: https://github.com/shencan03/yt-music-node/releases/tag/v0.1.2
[0.1.1]: https://github.com/shencan03/yt-music-node/releases/tag/v0.1.1
[0.1.0]: https://github.com/shencan03/yt-music-node/releases/tag/v0.1.0
