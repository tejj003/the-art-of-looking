import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { updateMonthly } from './update-monthly.mjs';

function record(id) {
  return {
    id, title: `Work ${id}`, share_license_status: 'CC0',
    url: `https://museum.example/art/${id}`,
    images: { web: { url: `https://images.example/${id}.jpg` } },
    did_you_know: `Fact ${id}`,
  };
}

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gallery-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'assets', 'art'), { recursive: true });
  await mkdir(path.join(root, 'assets', 'thumbs'), { recursive: true });
  const existing = Array.from({ length: 101 }, (_, i) => ({ id: `cma-${i + 1}`, title: `Existing ${i + 1}` }));
  await writeFile(path.join(root, 'artworks.json'), JSON.stringify(existing));
  const image = await sharp({ create: { width: 360, height: 240, channels: 3, background: '#778899' } }).jpeg().toBuffer();
  return { root, existing, image };
}

test('adds ten new works with images once per month, preserving existing records', async (t) => {
  const { root, existing, image } = await fixture(t);
  const records = Array.from({ length: 112 }, (_, i) => record(i + 1));
  records[101].share_license_status = 'restricted';
  let pageRequests = 0;
  const fetcher = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'openaccess-api.clevelandart.org') {
      pageRequests++;
      const skip = Number(url.searchParams.get('skip'));
      return Response.json({ info: { total: records.length }, data: records.slice(skip, skip + 100) });
    }
    return new Response(image, { headers: { 'content-type': 'image/jpeg' } });
  };
  const now = new Date('2027-01-01T06:17:00Z');
  assert.equal(await updateMonthly({ root, fetcher, now }), 10);
  const updated = JSON.parse(await readFile(path.join(root, 'artworks.json'), 'utf8'));
  assert.deepEqual(updated.slice(0, existing.length), existing);
  assert.equal(updated.length, 111);
  assert.equal(new Set(updated.map((item) => item.id)).size, updated.length);
  assert.ok(updated.slice(existing.length).every((item) => item.addedMonth === '2027-01' && item.license === 'CC0'));
  assert.equal(pageRequests, 2);
  const thumb = await sharp(path.join(root, 'assets', 'thumbs', 'cma-103.jpg')).metadata();
  assert.deepEqual([thumb.width, thumb.height], [180, 120]);
  assert.equal(await updateMonthly({ root, fetcher, now }), 0);
  assert.equal(pageRequests, 2);
});

test('does not publish a partial update if an image is invalid', async (t) => {
  const { root, existing, image } = await fixture(t);
  const records = Array.from({ length: 10 }, (_, i) => record(i + 102));
  const fetcher = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'openaccess-api.clevelandart.org') {
      return Response.json({ info: { total: records.length }, data: records });
    }
    if (url.pathname === '/105.jpg') return new Response('unavailable', { headers: { 'content-type': 'text/plain' } });
    return new Response(image, { headers: { 'content-type': 'image/jpeg' } });
  };
  await assert.rejects(updateMonthly({ root, fetcher, now: new Date('2027-02-01T00:00:00Z') }), /not an image/);
  assert.deepEqual(JSON.parse(await readFile(path.join(root, 'artworks.json'), 'utf8')), existing);
  assert.deepEqual(await readdir(path.join(root, 'assets', 'art')), []);
  assert.deepEqual(await readdir(path.join(root, 'assets', 'thumbs')), []);
});
