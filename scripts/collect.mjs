import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { clean, fromCleveland } from './cleveland.mjs';

const root = path.resolve(import.meta.dirname, '..');
const assetDir = path.join(root, 'assets', 'art');
const dataFile = path.join(root, 'artworks.json');
const target = { met: 1, cleveland: 349 };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response;
    } catch (error) {
      if (attempt === attempts - 1) throw new Error(`${url}: ${error.message}`);
      await sleep(500 * (attempt + 1));
    }
  }
}

async function json(url) {
  return (await get(url)).json();
}

function fromMet(record) {
  if (!record.isPublicDomain || !record.primaryImageSmall || !record.title) return null;
  const classification = clean(record.classification).toLowerCase();
  const medium = clean(record.medium).toLowerCase();
  if (!classification.includes('paint') && !medium.includes('paint') && !medium.includes('oil on') && !medium.includes('canvas')) return null;
  return {
    id: `met-${record.objectID}`,
    title: clean(record.title),
    artist: clean(record.artistDisplayName, 'Artist unknown'),
    date: clean(record.objectDate, 'Date unknown'),
    year: Number.isFinite(record.objectBeginDate) && record.objectBeginDate !== 0 ? record.objectBeginDate : null,
    medium: clean(record.medium, 'Medium not specified'),
    origin: clean(record.culture || record.artistNationality, 'Origin not specified'),
    museum: 'The Metropolitan Museum of Art',
    location: 'New York, New York, USA',
    gallery: clean(record.GalleryNumber) ? `Gallery ${clean(record.GalleryNumber)}` : '',
    collection: clean(record.department, 'Collection'),
    source: record.objectURL,
    credit: clean(record.creditLine),
    license: 'CC0',
    imageSource: record.primaryImageSmall,
    width: 0,
    height: 0,
    fact: '',
    description: '',
    isHighlight: Boolean(record.isHighlight),
  };
}

async function parallel(items, concurrency, fn) {
  let index = 0;
  const result = Array(items.length);
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (index < items.length) {
      const current = index++;
      try {
        result[current] = await fn(items[current], current);
      } catch (error) {
        console.error(`Skipped ${items[current]?.id || items[current]}: ${error.message}`);
      }
    }
  }));
  return result.filter(Boolean);
}

async function getCleveland() {
  const base = 'https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&cc0=1&type=Painting';
  const [highlights, facts] = await Promise.all([
    json(`${base}&highlight=1&limit=100`),
    json(`${base}&has_did_you_know=1&limit=1000`),
  ]);
  const seen = new Set();
  const selected = [];
  const records = [...highlights.data, ...facts.data];
  // Spread selections across the collection instead of taking a single historical department.
  const groups = new Map();
  for (const record of records) {
    const item = fromCleveland(record);
    if (!item || seen.has(item.id) || (!item.fact && !item.description)) continue;
    seen.add(item.id);
    const group = groups.get(item.collection) || [];
    group.push(item);
    groups.set(item.collection, group);
  }
  const buckets = [...groups.values()];
  while (selected.length < target.cleveland && buckets.some((bucket) => bucket.length)) {
    for (const bucket of buckets) {
      if (bucket.length && selected.length < target.cleveland) selected.push(bucket.shift());
    }
  }
  return selected;
}

async function getMet() {
  const record = JSON.parse(await readFile(path.join(root, 'scripts', 'met-seed-436105.json'), 'utf8'));
  const item = fromMet(record);
  return item ? [item] : [];
}

async function download(record) {
  const filename = `${record.id}.jpg`;
  const destination = path.join(assetDir, filename);
  try {
    const existing = await readFile(destination);
    if (existing.length > 1000) return { ...record, image: `assets/art/${filename}` };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const response = await get(record.imageSource);
  const type = response.headers.get('content-type') || '';
  if (!type.startsWith('image/')) throw new Error(`Unexpected content type: ${type}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1000) throw new Error('Image file is unexpectedly small');
  await writeFile(destination, bytes);
  return { ...record, image: `assets/art/${filename}` };
}

await mkdir(assetDir, { recursive: true });
const [cleveland, met] = await Promise.all([getCleveland(), getMet()]);
if (cleveland.length < target.cleveland || met.length < target.met) {
  throw new Error(`Insufficient records: Cleveland ${cleveland.length}/${target.cleveland}, Met ${met.length}/${target.met}`);
}
const interleaved = [];
for (let i = 0; i < Math.max(cleveland.length, met.length); i++) {
  if (met[i]) interleaved.push(met[i]);
  if (cleveland[i]) interleaved.push(cleveland[i]);
}
let complete = 0;
const downloaded = await parallel(interleaved, 4, async (record) => {
  const result = await download(record);
  complete++;
  if (complete % 25 === 0) console.log(`Images: ${complete}/${interleaved.length}`);
  return result;
});
if (downloaded.length !== interleaved.length) throw new Error(`Only ${downloaded.length}/${interleaved.length} images downloaded. Re-run to retry.`);
await writeFile(dataFile, `${JSON.stringify(downloaded, null, 2)}\n`);
console.log(`Saved ${downloaded.length} artworks to ${dataFile}`);
