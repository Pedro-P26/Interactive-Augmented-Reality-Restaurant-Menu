import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { validateMenu, adjacentItem, initialItem, itemsInCategory, euro } from '../src/catalog.js';
import { menuUrlForQr } from '../src/urls.js';
import { safeFile, server } from '../scripts/server.mjs';
const menu = JSON.parse(await readFile(new URL('../data/menu.json', import.meta.url), 'utf8'));

test('a carta tem dez produtos válidos e três categorias completas', () => {
  assert.equal(validateMenu(menu), menu);
  assert.deepEqual(menu.categories.map(category => itemsInCategory(menu, category.id).length), [4, 3, 3]);
  assert.equal(menu.items.length, 10);
  assert.match(euro(10.5), /10,50/);
  const duplicate = structuredClone(menu); duplicate.items[1].id = duplicate.items[0].id;
  assert.throws(() => validateMenu(duplicate));
});
test('a navegação atravessa categorias e dá a volta à carta em ambos os sentidos', () => {
  assert.equal(adjacentItem(menu, menu.items[3].id, 1).id, menu.items[4].id);
  assert.equal(adjacentItem(menu, menu.items.at(-1).id, 1).id, menu.items[0].id);
  assert.equal(adjacentItem(menu, menu.items[0].id, -1).id, menu.items.at(-1).id);
  assert.equal(initialItem(menu, '?prato=agua').id, 'agua');
  assert.equal(initialItem(menu, '?prato=inexistente').id, menu.items[0].id);
});
test('todos os modelos locais conservam a integridade, a licença e as texturas incorporadas', async () => {
  for (const item of menu.items) {
    const content = await readFile(new URL('../' + item.model.path, import.meta.url));
    assert.equal(content.toString('ascii', 0, 4), 'glTF', item.id);
    assert.equal(content.readUInt32LE(4), 2);
    assert.equal(content.readUInt32LE(8), content.length);
    assert.equal(createHash('sha256').update(content).digest('hex'), item.model.sha256);
    const gltf = JSON.parse(content.subarray(20, 20 + content.readUInt32LE(12)).toString());
    assert.ok(gltf.images.every(image => Number.isInteger(image.bufferView)));
    assert.ok(gltf.buffers.every(buffer => !buffer.uri));
    assert.equal(item.model.license, 'CC0-1.0');
  }
});
test('o QR aceita HTTPS e rejeita esquemas inválidos, credenciais e endereços de loopback', () => {
  assert.equal(menuUrlForQr('https://example.com/menu/?prato=agua#menu'), 'https://example.com/menu/');
  for (const url of ['http://example.com', 'javascript:alert(1)', 'https://localhost:5173', 'https://127.0.0.1', 'https://user:password@example.com', 'texto']) assert.equal(menuUrlForQr(url), null);
});
test('o servidor não disponibiliza ficheiros Git nem permite sair da pasta de conteúdo', async () => {
  const root = resolve('.');
  for (const url of ['/.git/config', '/%2e%2e%2f.git/config', '/%5c..%5csecret', '/%00', '/%zz']) assert.equal(safeFile(root, url), null);
  const app = server(root); await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${app.address().port}`;
    const response = await fetch(base + '/data/menu.json');
    assert.equal(response.status, 200); assert.equal((await response.json()).items.length, 10);
    assert.equal((await fetch(base + '/.git/config')).status, 403);
    assert.equal((await fetch(base + '/assets/modelos/inexistente.glb')).status, 404);
  } finally { await new Promise(resolve => app.close(resolve)); }
});
test('a app Android usa os recursos locais e declara a câmara e a ligação da ementa', async()=>{
  const config=JSON.parse(await readFile(new URL('../capacitor.config.json',import.meta.url),'utf8'));
  assert.equal(config.appId,'pt.ieu.mesaesabor');
  assert.equal(config.webDir,'dist');assert.equal(config.server.hostname,'localhost');
  assert.equal(config.server.androidScheme,'https');assert.equal(config.server.url,undefined);
  const manifest=await readFile(new URL('../android/app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
  assert.match(manifest,/android\.permission\.CAMERA/);
  assert.match(manifest,/android:scheme="mesaesabor" android:host="menu"/);
  assert.doesNotMatch(manifest,/android\.permission\.RECORD_AUDIO/);
});
