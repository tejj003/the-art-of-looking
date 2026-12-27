import { constants } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { fromCleveland } from './cleveland.mjs';

const projectRoot = path.resolve(import.meta.dirname, '..');
const api = 'https://openaccess-api.clevelandart.org/api/artworks/';
const monthlyCount = 10;
const pageSize = 100;

async function request(fetcher, url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (error) {
      if (attempt === 2) throw new Error(`Request failed for ${url}: ${error.message}`, { cause: error });
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
}

async function findNewArtworks(existing, fetcher) {
  const seen = new Set(existing.map((item) => item.id));
  const selected = [];
  for (let skip = 0; selected.length < monthlyCount; skip += pageSize) {
    const url = new URL(api);
    for (const [key, value] of Object.entries({
      has_image: '1', cc0: '1', type: 'Painting', has_did_you_know: '1',
      limit: String(pageSize), skip: String(skip),
    })) url.searchParams.set(key, value);
    const data = await (await request(fetcher, url)).json();
    if (!Array.isArray(data.data) || !Number.isInteger(data.info?.total) || data.info.total < 0) {
      throw new Error('The museum returned an invalid collection response.');
    }
    for (const record of data.data) {
      const item = fromCleveland(record);
      if (!item || seen.has(item.id) || (!item.fact && !item.description)) continue;
      seen.add(item.id);
      selected.push(item);
      if (selected.length === monthlyCount) break;
    }
    if (!data.data.length || skip + data.data.length >= data.info.total) break;
  }
  if (selected.length !== monthlyCount) {
    throw new Error(`Only ${selected.length} eligible new artworks found; ${monthlyCount} are required.`);
  }
  return selected;
}

export async function updateMonthly({ root = projectRoot, fetcher = fetch, now = new Date() } = {}) {
  const month = now.toISOString().slice(0, 7);
  const dataFile = path.join(root, 'artworks.json');
  const existing = JSON.parse(await readFile(dataFile, 'utf8'));
  if (!Array.isArray(existing) || !existing.length || existing.some((item) => !item?.id)) {
    throw new Error('The existing collection is empty or invalid.');
  }
  if (existing.some((item) => item.addedMonth === month)) {
    console.log(`The collection was already updated for ${month}.`);
    return 0;
  }

  const selected = await findNewArtworks(existing, fetcher);
  const staging = await mkdtemp(path.join(root, '.art-update-'));
  const created = [];
  try {
    const completed = [];
    for (const item of selected) {
      const response = await request(fetcher, item.imageSource);
      if (!(response.headers.get('content-type') || '').startsWith('image/')) {
        throw new Error(`Museum image is not an image: ${item.id}`);
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      const filename = `${item.id}.jpg`;
      const full = path.join(staging, filename);
      const thumbnail = path.join(staging, `thumb-${filename}`);
      const image = sharp(bytes, { failOn: 'error' }).rotate();
      const info = await image.clone().jpeg({ quality: 88 }).toFile(full);
      await image.clone().resize(180, 180, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(thumbnail);
      completed.push({ ...item, width: info.width, height: info.height, image: `assets/art/${filename}`, addedMonth: month });
    }

    for (const directory of ['art', 'thumbs']) await mkdir(path.join(root, 'assets', directory), { recursive: true });
    for (const item of completed) {
      const filename = `${item.id}.jpg`;
      for (const [source, directory] of [[filename, 'art'], [`thumb-${filename}`, 'thumbs']]) {
        const destination = path.join(root, 'assets', directory, filename);
        await copyFile(path.join(staging, source), destination, constants.COPYFILE_EXCL);
        created.push(destination);
      }
    }
    const temporaryData = path.join(staging, 'artworks.json');
    await writeFile(temporaryData, `${JSON.stringify([...existing, ...completed], null, 2)}\n`);
    await rename(temporaryData, dataFile);
    console.log(`Added ${completed.length} artworks for ${month}.`);
    return completed.length;
  } catch (error) {
    for (const filename of created) await unlink(filename);
    throw error;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await updateMonthly();
}
