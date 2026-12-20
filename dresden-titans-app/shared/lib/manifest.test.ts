import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import manifest from '../../app/manifest';

const { icons = [], ...data } = manifest();
const APPLE = { src: '/icon-apple-180.png', sizes: '180x180' };

test('Manifest enthält alle Pflichtangaben zum Installieren', () => {
  assert.equal(data.name, 'Coaches Vault | Dresden Titans');
  assert.ok(data.short_name && data.short_name.length <= 13, 'short_name wird unter dem Symbol abgeschnitten');
  assert.equal(data.start_url, '/');
  assert.equal(data.display, 'standalone');
  assert.equal(data.lang, 'de');
  const plain = icons.filter((icon) => icon.purpose !== 'maskable').map((icon) => icon.sizes);
  assert.deepEqual(plain, ['192x192', '512x512']);
  assert.ok(icons.some((icon) => icon.purpose === 'maskable' && icon.sizes === '512x512'));
});

test('Icons sind PNG-Dateien in der angegebenen Größe', () => {
  for (const { src, sizes } of [...icons, APPLE]) {
    const file = readFileSync(`public${src}`);
    assert.equal(file.toString('latin1', 1, 4), 'PNG', src);
    assert.equal(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, sizes, src);
  }
  assert.ok(readFileSync('app/layout.tsx', 'utf8').includes(APPLE.src));
});

// Als Text gelesen, weil der Import echtes Clerk bräuchte
test('proxy.ts lässt Manifest und Icons ohne Login durch', () => {
  const literal = /matcher: \[[^']*'((?:\\.|[^'])*)'/.exec(readFileSync('proxy.ts', 'utf8'))?.[1];
  assert.ok(literal, 'matcher in proxy.ts nicht gefunden');
  const matcher = new RegExp(`^${literal.replaceAll('\\\\', '\\')}$`);
  for (const path of ['/', '/drills', '/admin/users']) assert.match(path, matcher);
  for (const path of ['/manifest.webmanifest', '/favicon.ico', APPLE.src, ...icons.map((icon) => icon.src)]) assert.doesNotMatch(path, matcher);
});
