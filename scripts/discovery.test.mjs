import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dailyArtwork, guidedLooking, moods, relatedArtworks, surpriseArtwork } from '../discovery.js';

const artworks = JSON.parse(await readFile(new URL('../artworks.json', import.meta.url)));

test('daily artwork is shared across time zones and stable as monthly works are added', () => {
  const first = dailyArtwork(artworks, new Date('2026-12-27T01:00:00Z'));
  assert.equal(first.id, dailyArtwork(artworks, new Date('2026-12-27T23:59:59Z')).id);
  assert.equal(first.id, dailyArtwork([...artworks, { id: 'new', addedMonth: '2027-01' }], new Date('2026-12-27T12:00:00Z')).id);
});

test('surprise excludes recent works until the collection is exhausted', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(surpriseArtwork(items, ['a', 'b'], () => 0).id, 'c');
  assert.equal(surpriseArtwork(items, ['a', 'b', 'c'], () => 0).id, 'b');
  assert.equal(surpriseArtwork([], [], () => 0), null);
});

test('curated moods and guided details reference real artworks and valid targets', () => {
  const ids = new Set(artworks.map((item) => item.id));
  assert.ok(Object.keys(guidedLooking).length >= 15);
  for (const mood of moods) {
    assert.ok(mood.description, `${mood.id} description`);
    assert.ok(mood.ids.length > 0);
    for (const id of mood.ids) assert.ok(ids.has(id), `${mood.id}: ${id}`);
  }
  for (const [id, guide] of Object.entries(guidedLooking)) {
    assert.ok(ids.has(id), id);
    assert.ok(guide.x >= 0 && guide.x <= 1 && guide.y >= 0 && guide.y <= 1);
    assert.ok(guide.question && guide.hint && guide.answer);
  }
});

test('related works are distinct and never recommend the current work', () => {
  for (const item of artworks) {
    const related = relatedArtworks(item, artworks);
    assert.equal(related.length, 3);
    assert.equal(new Set(related.map((entry) => entry.item.id)).size, 3);
    assert.ok(related.every((entry) => entry.item.id !== item.id));
  }
});

test('recommendation reasons describe the actual connection or artwork', () => {
  const source = { id: 'a', artist: 'Example artist', origin: 'Japan', medium: 'ink on paper', year: 1824 };
  const items = [
    source,
    { id: 'b', artist: 'Example artist' },
    { id: 'c', artist: 'Another artist', origin: 'Japan' },
    { id: 'd', artist: 'Third artist', medium: 'ink on paper' },
  ];
  assert.deepEqual(relatedArtworks(source, items).map(({ reason }) => reason), [
    'Also by Example artist', 'Also from Japan', 'Same medium: ink on paper',
  ]);
  assert.equal(relatedArtworks({ id: 'x' }, [{ id: 'x' }, { id: 'y', artist: 'A', date: '1900' }])[0].reason, 'A · 1900');
  const dated = [
    { id: 'a', artist: 'A', year: 1900 },
    { id: 'b', artist: 'A', year: 1800 },
    { id: 'c', artist: 'A', year: 1902 },
  ];
  assert.equal(relatedArtworks(dated[0], dated)[0].item.id, 'c');
});
