import test from 'node:test';
import assert from 'node:assert/strict';
import { moodTileLayout } from '../sphere.js';

test('mood previews stay separated across rotation and retain visible handscroll detail', () => {
  for (const [width, height] of [[320, 500], [1200, 700]]) {
    const radius = Math.min(width * (width <= 600 ? .49 : .43), height * .43);
    for (const direction of [-1, 0, 1]) {
      const tiles = Array.from({ length: 5 }, (_, index) => moodTileLayout({
        x: width / 2 + direction * radius,
        y: height / 2 + (index % 2 ? direction : -direction) * radius,
        point: { image: { naturalWidth: index === 0 ? 900 : 600, naturalHeight: index === 0 ? 61 : 800 } },
      }, index, 5, width, height, radius));
      assert.ok(tiles[0].height >= tiles[0].width / 1.6);
      assert.ok(tiles[0].sourceWidth < 900);
      for (const [index, tile] of tiles.entries()) {
        assert.ok(tile.x >= 0 && tile.y >= 0 && tile.x + tile.width <= width && tile.y + tile.height <= height);
        for (const other of tiles.slice(index + 1)) {
          assert.ok(tile.x + tile.width <= other.x || other.x + other.width <= tile.x || tile.y + tile.height <= other.y || other.y + other.height <= tile.y);
        }
      }
    }
  }
});
