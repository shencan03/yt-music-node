/** Ports of the tests upstream added between 488dbf3 and 7ae8f3f, plus the port's own differences. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { YTMusic, type PlaylistSortOrder } from "../../src/index.ts";
import { sapisidFromCookie } from "../../src/auth/browser.ts";
import { parseMixedContent, parseNonMusicAudioTrack } from "../../src/parsers/browsing.ts";
import { parseSearchSuggestions } from "../../src/parsers/search.ts";
import { fakeFetch, json } from "../helpers.ts";

const load = (name: string): any => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));

function clientReturning(response: unknown, auth?: Record<string, string>) {
  const fetch = fakeFetch(() => json(response));
  return { ytm: new YTMusic({ visitorData: "V", fetch, ...(auth && { auth }) }), fetch };
}

const browse = (browseId: string, pageType: string) => ({
  browseEndpoint: { browseId, browseEndpointContextSupportedConfigs: { browseEndpointContextMusicConfig: { pageType } } },
});
const twoRow = (text: string, titleEndpoint?: object, extra: object = {}) => ({
  musicTwoRowItemRenderer: {
    title: { runs: [{ text, ...(titleEndpoint && { navigationEndpoint: titleEndpoint }) }] },
    subtitle: { runs: [{ text: "Artist" }] },
    ...extra,
  },
});
const playlist = (id: string) => twoRow(id, browse(`VL${id}`, "MUSIC_PAGE_TYPE_PLAYLIST"));
const album = (id: string) => twoRow(id, browse(id, "MUSIC_PAGE_TYPE_ALBUM"));
const song = twoRow("Song", undefined, { navigationEndpoint: { watchEndpoint: { videoId: "v1", playlistId: "RDAMVMv1" } } });
const unknown = twoRow("New thing", browse("X1", "MUSIC_PAGE_TYPE_FROM_THE_FUTURE"));

const grid = (items: object[], title?: string) => ({
  gridRenderer: { items, ...(title && { header: { gridHeaderRenderer: { title: { runs: [{ text: title }] } } } }) },
});
const carousel = (contents: object[], title: string) => ({
  musicCarouselShelfRenderer: {
    header: { musicCarouselShelfBasicHeaderRenderer: { title: { runs: [{ text: title }] } } },
    contents,
  },
});
const description = {
  musicDescriptionShelfRenderer: { header: { runs: [{ text: "About" }] }, description: { runs: [{ text: "Some text" }] } },
};

it("getArtist finds the songs behind a promo carousel without a header", async () => {
  const { ytm } = clientReturning(load("2026_11_get_artist_promo_carousel.json"));
  const artist: any = await ytm.getArtist("UCJyuVUIg-MCLF_LcccnzW3g");
  expect(artist.name).toBe("YSY A");
  expect(artist.songs.results).toHaveLength(5);
  for (const track of artist.songs.results) expect(track.videoId).toBeTruthy();
  expect(artist.albums.results).toHaveLength(1);
  expect(artist.albums.results[0]).toMatchObject({ title: "EL TRAP DE TU PAÍS", browseId: "MPREb_KLhmExkBStk" });
});

it("search parses a video as top result", async () => {
  const { ytm } = clientReturning(load("2026_12_search_top_result_video.json"));
  const results = await ytm.search("Fuel Eminem");
  expect(results[0]).toMatchObject({ category: "Top result", resultType: "video", videoId: "t5H_CewqpKA" });
});

describe("parseSearchSuggestions", () => {
  const suggestion = (query: string) => ({
    suggestion: { runs: [{ text: query }] },
    navigationEndpoint: { searchEndpoint: { query } },
  });
  const suggestions = [
    { historySuggestionRenderer: { ...suggestion("faded"), serviceEndpoint: { feedbackEndpoint: { feedbackToken: "token" } } } },
    { searchSuggestionRenderer: suggestion("faded remix") },
  ];
  const result = { musicResponsiveListItemRenderer: { flexColumns: [] } };
  const section = (contents: object[]) => ({ searchSuggestionsSectionRenderer: { contents } });

  it.each<[string, any]>([
    ["suggestions section", { contents: [section(suggestions), section([result])] }],
    [
      "music shelf mixed with results",
      { contents: [{ sectionListRenderer: { contents: [{ musicShelfRenderer: { contents: [...suggestions, result] } }] } }] },
    ],
  ])("%s", (_name, response) => {
    expect(parseSearchSuggestions(response, false)).toEqual(["faded", "faded remix"]);
    expect(parseSearchSuggestions(response, true)).toMatchObject([
      { fromHistory: true, feedbackToken: "token" },
      { fromHistory: false, feedbackToken: null },
    ]);
  });

  it.each<[string, any]>([
    ["no contents", {}],
    ["empty contents", { contents: [] }],
    ["empty section", { contents: [section([])] }],
  ])("%s", (_name, response) => {
    expect(parseSearchSuggestions(response, true)).toEqual([]);
  });
});

describe("moods and genres", () => {
  const page = (sections: object[]) => ({
    contents: {
      singleColumnBrowseResultsRenderer: { tabs: [{ tabRenderer: { content: { sectionListRenderer: { contents: sections } } } }] },
    },
  });
  const response = page([
    carousel([song, playlist("PL1")], "Songs and more"),
    carousel([album("MPREb_1")], "Albums"),
    grid([playlist("PL2")], "Playlists"),
    description,
  ]);

  it("getMoodsGenres returns every row with its mixed contents", async () => {
    const { ytm, fetch } = clientReturning(response);
    const rows = await ytm.getMoodsGenres("PARAMS");
    expect(JSON.parse(fetch.requests[0]!.body!)).toMatchObject({
      browseId: "FEmusic_moods_and_genres_category",
      params: "PARAMS",
    });
    expect(rows.map((row) => row.title)).toEqual(["Songs and more", "Albums", "Playlists", "About"]);
    expect(rows[0]!.contents).toMatchObject([{ videoId: "v1" }, { playlistId: "PL1" }]);
    expect(rows[1]!.contents).toMatchObject([{ browseId: "MPREb_1" }]);
    expect(rows[2]!.contents).toMatchObject([{ playlistId: "PL2" }]);
    expect(rows[3]!.contents).toBe("Some text");
  });

  it("getMoodPlaylists returns only playlists, not albums or songs with a playlistId", async () => {
    const playlists = await clientReturning(response).ytm.getMoodPlaylists("PARAMS");
    expect(playlists.map((p) => p.playlistId)).toEqual(["PL1", "PL2"]);
  });
});

describe("parseMixedContent", () => {
  it("skips unknown page types instead of returning null items", () => {
    expect(parseMixedContent([carousel([unknown, playlist("PL1")], "Row")])[0]!.contents).toMatchObject([{ playlistId: "PL1" }]);
  });

  it("parses grids without a header", () => {
    expect(parseMixedContent([grid([playlist("PL1")])])).toMatchObject([{ title: null, contents: [{ playlistId: "PL1" }] }]);
  });

  const page = browse("MPED1", "MUSIC_PAGE_TYPE_NON_MUSIC_AUDIO_TRACK_PAGE");
  const track = (runs: object[], extra: object = {}): any =>
    twoRow("Rain", page, { navigationEndpoint: page, subtitle: { runs }, ...extra }).musicTwoRowItemRenderer;
  const overlay = {
    thumbnailOverlay: {
      musicItemThumbnailOverlayRenderer: {
        content: { musicPlayButtonRenderer: { playNavigationEndpoint: { watchEndpoint: { videoId: "v9" } } } },
      },
    },
  };
  const channel = { text: "Sounds", navigationEndpoint: browse("UC1", "MUSIC_PAGE_TYPE_USER_CHANNEL") };

  it("parses non-music audio tracks", () => {
    const item = track([{ text: "15 min 30 sec" }, { text: " • " }, channel], overlay);
    expect(parseMixedContent([carousel([{ musicTwoRowItemRenderer: item }], "Sleep")])[0]!.contents).toEqual([
      {
        title: "Rain",
        videoId: "v9",
        artists: [{ name: "Sounds", id: "UC1" }],
        browseId: "MPED1",
        thumbnails: null,
        duration: "15 min 30 sec",
      },
    ]);
  });

  it("falls back to the queue menu for the videoId", () => {
    const menu = {
      menu: {
        menuRenderer: {
          items: [
            { menuNavigationItemRenderer: {} },
            { menuServiceItemRenderer: { serviceEndpoint: { queueAddEndpoint: { queueTarget: { videoId: "v8" } } } } },
          ],
        },
      },
    };
    expect(parseNonMusicAudioTrack(track([], menu))).toMatchObject({ videoId: "v8", artists: [], duration: null });
    expect(parseNonMusicAudioTrack(track([])).videoId).toBeNull();
  });

  it.each([
    ["45 sec", "45 sec"],
    ["8 min", "8 min"],
    ["1 hr 2 min", "1 hr 2 min"],
    ["12M views", null],
  ])("duration %s", (text, duration) => {
    expect(parseNonMusicAudioTrack(track([{ text }])).duration).toBe(duration);
  });
});

it.each<[PlaylistSortOrder, object]>([
  ["MANUAL", { action: "ACTION_SET_PLAYLIST_VIDEO_ORDER", playlistVideoOrder: 0 }],
  ["NEWEST_FIRST", { action: "ACTION_SET_PLAYLIST_VIDEO_ORDER", playlistVideoOrder: 1 }],
  ["NEWEST_LAST", { action: "ACTION_SET_PLAYLIST_VIDEO_ORDER", playlistVideoOrder: 2 }],
  ["TOP_VOTED", { action: "ACTION_SET_PLAYLIST_VIDEO_ORDER", playlistVideoOrder: 6 }],
  ["TITLE", { action: "ACTION_SET_PLAYLIST_DYNAMIC_SORT_PREFERENCE", playlistDynamicSortPreference: 1 }],
  ["ARTIST", { action: "ACTION_SET_PLAYLIST_DYNAMIC_SORT_PREFERENCE", playlistDynamicSortPreference: 2 }],
  ["ALBUM", { action: "ACTION_SET_PLAYLIST_DYNAMIC_SORT_PREFERENCE", playlistDynamicSortPreference: 3 }],
])("editPlaylist sortOrder %s", async (sortOrder, action) => {
  const { ytm, fetch } = clientReturning(
    { status: "STATUS_SUCCEEDED" },
    { cookie: "__Secure-3PAPISID=sap", "x-goog-authuser": "0", origin: "https://music.youtube.com" },
  );
  await ytm.editPlaylist("PL1", { sortOrder });
  expect(JSON.parse(fetch.requests.at(-1)!.body!).actions).toEqual([action]);
});

it.each([
  "SID=fake; [object Object]=dummy; __Secure-3PAPISID=sap",
  "SID=fake; bad/name=dummy; __Secure-3PAPISID=sap",
  'foo=a"b; __Secure-3PAPISID=sap; bar=c"d',
])("reads the SAPISID next to malformed cookies: %s", (cookie) => {
  expect(sapisidFromCookie(cookie)).toBe("sap");
});
