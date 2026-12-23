// Updates src/content/photos.json and its images from the site-* tags on Flickr.
// Flickr reserves API keys for Pro accounts, so this uses its public feeds instead.
import { existsSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { themes } from "../src/site.ts";

const { FLICKR_USER } = process.env;
if (!FLICKR_USER) throw new Error("FLICKR_USER is not set");
const data = "src/content/photos.json";
const imagePath = (id) => `src/content/photos/${id}.jpg`;
// A feed holds the 20 newest photos, and randomly misses some, so it is read several times.
const feedSize = 20;
const reads = 6;

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

async function readFeed(tag) {
  const query = new URLSearchParams({ id: FLICKR_USER, tags: tag, format: "json", nojsoncallback: "1" });
  const { items } = await (await get(`https://www.flickr.com/services/feeds/photos_public.gne?${query}`)).json();
  return items.map(({ title, link, media }) => ({
    id: link.match(/(\d+)\/$/)[1],
    title,
    image: media.m.replace("_m.jpg", "_b.jpg"),
  }));
}

async function tagged(tag) {
  const found = new Map();
  for (let read = 0; read < reads; read++) {
    if (read) await wait(1500);
    for (const photo of await readFeed(tag)) found.set(photo.id, photo);
  }
  return [...found.values()];
}

const current = JSON.parse(await readFile(data, "utf8"));
const feeds = Object.fromEntries(await Promise.all(themes.map(async ({ id, tag }) => [id, await tagged(tag)])));
if (Object.values(feeds).every((photos) => !photos.length)) throw new Error("No tagged photo found on Flickr");

const next = new Map();
for (const [theme, photos] of Object.entries(feeds)) {
  for (const { id, title, image } of photos) {
    next.set(id, { id, theme, title, image: `./photos/${id}.jpg` });
    if (existsSync(imagePath(id))) continue;
    await writeFile(imagePath(id), Buffer.from(await (await get(image)).arrayBuffer()));
    console.log(`added ${id} ${title}`);
  }
}
for (const photo of current) {
  if (next.has(photo.id)) continue;
  // Photos older than a full feed cannot be checked, so they stay until removed by hand.
  const ids = feeds[photo.theme].map(({ id }) => Number(id));
  if (ids.length >= feedSize && Number(photo.id) < Math.min(...ids)) {
    next.set(photo.id, photo);
  } else {
    await rm(imagePath(photo.id), { force: true });
    console.log(`removed ${photo.id} ${photo.title}`);
  }
}

const photos = [...next.values()].sort((a, b) => Number(b.id) - Number(a.id));
await writeFile(data, JSON.stringify(photos, null, 2) + "\n");
console.log(`${photos.length} photos`);
