import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
globalThis.localStorage = { getItem: () => 'en', setItem() {} };
const { localizeMenu } = await import('../src/menu-translations.js');
const { validateMenu } = await import('../src/catalog.js');
const menu = JSON.parse(await readFile(new URL('../data/menu.json', import.meta.url), 'utf8'));

test('os pontos 3D referem ingredientes existentes e estão todos traduzidos', async () => {
  const english = localizeMenu(menu);
  for (const [index, item] of menu.items.entries()) {
    assert.ok(item.points.length >= 1, item.id);
    item.points.forEach((point, position) => {
      const translated = english.items[index].points[position];
      assert.notEqual(translated.note, point.note, `${item.id}: ${point.ingredient}`);
      assert.ok(english.items[index].ingredients.includes(translated.ingredient));
    });
  }
  const invalid = structuredClone(menu); invalid.items[0].points[0].ingredient = 'inexistente';
  assert.throws(() => validateMenu(invalid));
  const outside = structuredClone(menu); outside.items[0].points[0].position = [0, 2, 0];
  assert.throws(() => validateMenu(outside));
});
test('a interface tem as mesmas mensagens em português e inglês', async () => {
  const source = await readFile(new URL('../src/i18n.js', import.meta.url), 'utf8');
  const messages = new Function(source.slice(0, source.indexOf('let language')) + 'return messages;')();
  assert.deepEqual(Object.keys(messages.en).sort(), Object.keys(messages.pt).sort());
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n="(\w+)"/g)) assert.ok(messages.pt[key], key);
});
