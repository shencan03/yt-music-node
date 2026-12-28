---
title: getMoodsGenres
summary: "Everything on a mood or genre page"
auth: none
order: 3
---

# `getMoodsGenres`

<MethodInfo />

The page of a mood or genre as rows, each with a `title` and mixed `contents`: songs, playlists, music videos and albums, in the same format as [`getHome`](/api/browsing/getHome). For the playlists alone, use [`getMoodPlaylists`](/api/explore/getMoodPlaylists).

```ts
const categories = await ytm.getMoodCategories();
const chill = Object.values(categories).flat().find((c) => c.title === "Chill");
if (chill) {
  for (const row of await ytm.getMoodsGenres(chill.params)) {
    console.log(row.title, Array.isArray(row.contents) ? row.contents.length : "");
  }
}
```

## Reference

```ts
getMoodsGenres(params: string, options?: CallOptions): Promise<HomeSection[]>
```

### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `params` | `string` | yes | the `params` of a category from `getMoodCategories` |

### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `signal` | `AbortSignal` | – | cancels the call |

### Returns

A promise of [`HomeSection`](/reference/interfaces/HomeSection)`[]`.

## Coming from ytmusicapi

This is `get_moods_genres` in ytmusicapi. See the [migration guide](/guide/migration).
