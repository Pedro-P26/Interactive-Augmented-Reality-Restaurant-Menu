import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { server } from '../scripts/server.mjs';

const modulePath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const part = process.argv[2] ?? 'all';
if (!['all', 'ui', 'ar', 'gestos', 'captura'].includes(part)) throw new Error('Usa ui, ar, gestos, captura ou nenhum argumento.');
const runs = name => part === 'all' || part === name;
if (runs('ui')) await import('../scripts/build.mjs');
const root = resolve('.');
const app = server(root);
await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${app.address().port}`;
await mkdir('test-results', { recursive: true });
const launchOptions = { headless: true, args: ['--enable-unsafe-swiftshader'] };
if (process.env.BROWSER_EXECUTABLE) launchOptions.executablePath = process.env.BROWSER_EXECUTABLE;
let browser;
const results = [];
const errors = [];
// Mimics the real Android bridge, which does not include registerPlugin.
function installBridge() {
  if (window !== window.top) return;
  const method = name => ({ name, rtype: 'promise' });
  window.androidBridge = {};
  window.__handlers = {};
  window.Capacitor = {
    Plugins: {},
    PluginHeaders: [
      { name: 'App', methods: [{ name: 'addListener' }, method('getLaunchUrl'), method('minimizeApp')] },
      { name: 'MenuNative', methods: [method('savePhoto'), method('speak'), method('stopSpeaking')] },
    ],
    nativePromise: async (plugin, name, options) => window.__handlers[`${plugin}.${name}`]?.(options),
    nativeCallback: (plugin, name, options, callback) => { (window.__nativeCallbacks ??= {})[options.eventName] = callback; return '1'; },
  };
}
async function arFeatures(section) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['camera'], hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(installBridge);
  await page.addInitScript(() => {
    if (window !== window.top) return;
    window.__native = { photos: [], speech: [], stops: 0 };
    Object.assign(window.__handlers, {
      'MenuNative.savePhoto': value => { if (window.__native.fail) throw new Error('Falha simulada'); window.__native.photos.push(value); return { saved: true }; },
      'MenuNative.speak': value => { window.__native.speech.push(value); return new Promise(resolve => { window.__native.endSpeech = resolve; }); },
      'MenuNative.stopSpeaking': () => { window.__native.stops++; window.__native.endSpeech?.(); },
    });
    window.__toasts = [];
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => {
      const text = document.querySelector('#ar-toast').textContent; if (text) window.__toasts.push(text);
    }).observe(document.querySelector('#ar-toast'), { childList: true, characterData: true, subtree: true }));
  });
  const toast = text => page.waitForFunction(value => window.__toasts.some(entry => entry.includes(value)), text, { timeout: 10000 });
  const clearToasts = () => page.evaluate(() => { window.__toasts = []; });
  await page.goto(base);
  await page.locator('#enter-ar').click();
  await page.waitForFunction(() => document.querySelector('#tracking-status').classList.contains('found'), null, { timeout: 30000 });
  await toast('Marcador encontrado');
  const frame = await (await page.locator('#ar-viewport iframe').elementHandle()).contentFrame();
  const loaded = id => frame.waitForFunction(value => document.querySelector('#ar-model-rig [data-loaded="true"]')?.dataset.item === value, id);
  await loaded('pizza-margherita');
  assert.equal(await frame.evaluate(() => document.querySelectorAll('[ingredient-point]').length), 4);

  if (section === 'gestos') {
  const orientation = () => frame.evaluate(() => document.getElementById('ar-model-rig').object3D.quaternion.toArray());
  await clearToasts();
  await page.mouse.move(195, 330); await page.mouse.down(); await page.mouse.move(195, 420, { steps: 5 }); await page.mouse.up();
  await toast('A rodar o prato');
  const vertical = await orientation();
  assert.ok(Math.abs(vertical[0]) > .2, `rotação vertical: ${vertical}`);
  await page.mouse.move(150, 330); await page.mouse.down(); await page.mouse.move(250, 330, { steps: 5 }); await page.mouse.up();
  assert.notDeepEqual(await orientation(), vertical);
  assert.equal(await page.evaluate(() => window.__toasts.filter(text => text === 'A rodar o prato').length), 2);
  assert.equal(await page.locator('#ar-ingredients').getAttribute('aria-pressed'), 'false');
  await page.locator('#ar-overlay [data-action="zoom-in"]').click(); await toast('Tamanho: 115%');
  for (let i = 0; i < 4; i++) await page.locator('#ar-overlay [data-action="zoom-in"]').click();
  await toast('Tamanho máximo: 160%');
  await page.locator('#ar-overlay [data-action="reset"]').click(); await toast('Vista reposta');
  record('Na câmara, o prato roda em todas as direções e cada gesto mostra a sua mensagem.');

  await page.locator('#ar-ingredients').click(); await toast('Ingredientes abertos');
  const panel = () => frame.evaluate(() => { const c = document.querySelector('#ingredient-panel').components['ingredient-panel']; return { visible: c.el.object3D.visible, ...c.screen }; });
  await frame.waitForFunction(() => document.querySelector('#ingredient-panel').object3D.visible);
  await page.waitForTimeout(600);
  const box = await panel();
  const bottom = await page.locator('.ar-bottom').boundingBox();
  const back = await page.locator('.ar-top').boundingBox();
  assert.ok(box.y - box.height / 2 > back.y + back.height, 'painel atrás dos botões do topo');
  assert.ok(box.width >= 280, 'painel demasiado pequeno para ler');
  assert.ok(box.x - box.width / 2 >= 0 && box.x + box.width / 2 <= 390 && box.y + box.height / 2 <= bottom.y, JSON.stringify(box));
  assert.equal(await page.locator('#detail-dialog').isVisible(), false);
  await page.waitForTimeout(1200);
  const labels = await frame.evaluate(() => [...document.querySelectorAll('[ingredient-callout]')].map(element => element.components['ingredient-callout'].screen));
  assert.equal(labels.length, 4);
  labels.forEach((a, index) => {
    assert.ok(a.x - a.width / 2 >= 0 && a.x + a.width / 2 <= 390 && a.y + a.height / 2 <= bottom.y + 20, `etiqueta fora do ecrã: ${JSON.stringify(a)}`);
    for (const b of labels.slice(index + 1)) assert.ok(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2, 'etiquetas sobrepostas');
  });
  await page.screenshot({ path: 'test-results/ar-painel.png' });
  await page.locator('#ar-ingredients').click(); await toast('Ingredientes fechados');
  await page.locator('#ar-overlay [data-action="next"]').click(); await toast('A carregar Hambúrguer'); await toast('pronto a explorar'); await loaded('hamburguer');
  for (let i = 0; i < 2; i++) await page.locator('#ar-overlay [data-action="rotate-up"]').click();
  await page.waitForTimeout(800);
  const point = await frame.evaluate(() => {
    const scene = document.querySelector('a-scene'), rect = scene.canvas.getBoundingClientRect();
    const at = document.querySelectorAll('[ingredient-point]')[1].object3D.getWorldPosition(new AFRAME.THREE.Vector3());
    at.applyMatrix4(scene.camera.matrixWorld.clone().invert()).applyMatrix4(scene.camera.projectionMatrix);
    return { x: rect.left + (at.x + 1) * rect.width / 2, y: rect.top + (1 - at.y) * rect.height / 2 };
  });
  await page.mouse.click(point.x, point.y);
  await page.waitForFunction(() => document.querySelector('#announcement').textContent === 'queijo cheddar. Derretido sobre a carne.');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: 'test-results/ar-ingrediente.png' });
  record('O painel de ingredientes A-Frame abre, cabe no ecrã de 390 px e destaca o ingrediente tocado.');

  } else {
  await page.locator('#ar-overlay [data-action="next"]').click(); await loaded('hamburguer');
  await page.locator('#ar-sound').click(); await toast('Som desligado');
  assert.equal(await page.evaluate(() => localStorage.getItem('cantinho-sound')), 'off');
  await page.locator('#ar-sound').click(); await toast('Som ligado');
  await page.locator('#ar-listen').click(); await toast('A ler a descrição');
  assert.match(await page.evaluate(() => window.__native.speech[0].text), /Hambúrguer.*queijo cheddar/s);
  await page.locator('#ar-listen').click(); await toast('Narração parada');
  await page.locator('#ar-listen').click();
  await page.locator('#ar-overlay [data-action="next"]').click();
  assert.equal(await page.evaluate(() => window.__native.stops), 2);
  await loaded('esparguete');
  record('O som pode ser desligado e a narração para a pedido e ao trocar de prato.');

  await page.waitForFunction(() => !document.querySelector('#ar-photo').disabled);
  await page.locator('#ar-photo').click();
  await page.locator('.photo-preview').waitFor();
  await page.screenshot({ path: 'test-results/ar-fotografia.png' });
  await page.evaluate(() => { window.__native.fail = true; });
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByText('Não foi possível guardar a fotografia.', { exact: false }).waitFor();
  await page.evaluate(() => { window.__native.fail = false; });
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByText('Fotografia guardada na galeria').waitFor();
  const photo = await page.evaluate(() => window.__native.photos[0]);
  assert.match(photo.name, /^cantinho-esparguete-\d+\.png$/);
  assert.equal(Buffer.from(photo.data, 'base64').toString('latin1', 1, 4), 'PNG');
  await page.locator('#close-dialog').click();
  record('A fotografia é mostrada, entregue ao plugin nativo e permite repetir após uma falha.');

  const marker = name => frame.evaluate(value => document.querySelector('a-marker').emit(value), name);
  await clearToasts();
  await marker('markerLost'); await page.waitForTimeout(300); await marker('markerFound'); await page.waitForTimeout(1000);
  assert.equal(await page.evaluate(() => window.__toasts.some(text => text.includes('perdido'))), false);
  await page.locator('#ar-ingredients').click(); await toast('Ingredientes abertos');
  await marker('markerLost'); await toast('Marcador perdido');
  assert.equal(await frame.evaluate(() => document.querySelector('#ingredient-panel').object3D.visible), true);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/ar-sem-marcador.png' });
  record('A perda do marcador só é avisada após um segundo e os ingredientes continuam acessíveis.');
  }
  await page.locator('#exit-ar').click();
  await context.close();
}
const record = label => { results.push(label); console.log('PASS', label, `(${Math.round(performance.now() / 1000)} s)`); };
try {
  browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  if (runs('ui')) {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const loaded = id => page.waitForFunction(value => document.querySelector('#preview-model-rig [data-loaded="true"]')?.dataset.item === value, id);
  const menu = JSON.parse(await readFile('data/menu.json', 'utf8'));
  await loaded(menu.items[0].id);
  assert.equal(await page.locator('#product-name').innerText(), 'Pizza Margherita');
  for (let index = 1; index < menu.items.length; index++) {
    await page.locator('#product-layout [data-action="next"]').click();
    await loaded(menu.items[index].id);
    assert.equal(await page.locator('#product-name').innerText(), menu.items[index].name);
  }
  await page.locator('#product-layout [data-action="next"]').click(); await loaded('pizza-margherita');
  record('Os dez modelos reais carregam e a navegação percorre toda a ementa.');
  await page.locator('#product-layout [data-action="rotate-right"]').click();
  assert.ok(await page.evaluate(() => document.getElementById('preview-model-rig').object3D.rotation.y > .4));
  await page.locator('#product-layout [data-action="zoom-in"]').click();
  assert.ok(await page.evaluate(() => document.getElementById('preview-model-rig').object3D.scale.x > 1));
  await page.locator('#product-layout [data-action="reset"]').click();
  assert.equal(await page.evaluate(() => document.getElementById('preview-model-rig').object3D.rotation.y), 0);
  await page.locator('#product-layout [data-action="rotate-down"]').click();
  assert.ok(await page.evaluate(() => document.getElementById('preview-model-rig').object3D.rotation.x > .4));
  await page.locator('#product-layout [data-action="reset"]').click();
  const stage = await page.locator('#preview-viewport').boundingBox();
  await page.mouse.move(stage.x + 200, stage.y + 100); await page.mouse.down();
  await page.mouse.move(stage.x + 200, stage.y + 220, { steps: 4 }); await page.mouse.up();
  assert.ok(await page.evaluate(() => document.getElementById('preview-model-rig').object3D.rotation.x > .8));
  await page.locator('#product-layout [data-action="reset"]').click();
  record('Os controlos alteram o objeto 3D e repõem a vista.');
  await page.getByRole('button', { name: 'Bebidas', exact: true }).click(); await loaded('sumo-laranja');
  await page.locator('#ingredients-button').click();
  assert.match(await page.locator('#detail-dialog').innerText(), /laranja/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#ingredients-button').evaluate(element => document.activeElement === element), true);
  record('Categorias, ingredientes e retorno do foco funcionam.');

  const nativePage=await context.newPage();
  await nativePage.addInitScript(installBridge);
  await nativePage.addInitScript(() => {
    window.__minimizeCount = 0;
    window.__handlers['App.getLaunchUrl'] = () => ({ url: 'mesaesabor://menu?prato=cheesecake' });
    window.__handlers['App.minimizeApp'] = () => { window.__minimizeCount++; };
    window.__handlers['MenuNative.speak'] = value => { window.__spoken = value; throw new Error('Sem voz'); };
  });
  await nativePage.goto(base);
  await nativePage.waitForFunction(()=>document.querySelector('#product-name').textContent==='Cheesecake de frutos vermelhos');
  await nativePage.locator('#ingredients-button').click();
  await nativePage.getByRole('button', { name: 'Ouvir descrição' }).click();
  await nativePage.getByText('A leitura em voz alta não está disponível', { exact: false }).waitFor();
  assert.equal(await nativePage.evaluate(() => window.__spoken.lang), 'pt-PT');
  await nativePage.evaluate(()=>window.__nativeCallbacks.backButton());
  assert.equal(await nativePage.locator('dialog').isVisible(),false);
  await nativePage.evaluate(()=>window.__nativeCallbacks.backButton());
  assert.equal(await nativePage.evaluate(()=>window.__minimizeCount),1);
  await nativePage.evaluate(()=>window.__nativeCallbacks.appUrlOpen({url:'mesaesabor://menu?prato=agua'}));
  assert.equal(await nativePage.locator('#product-name').innerText(),'Água sem gás');
  await nativePage.close();
  record('A integração de ciclo de vida Android e as ligações de produto funcionam com uma ponte nativa simulada.');
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Sobremesas', exact: true }).click(); await loaded('bolo-chocolate');
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
  record('O layout de 390 px não tem deslocamento horizontal.');
  await page.close();
  const failurePage = await context.newPage();
  await failurePage.route('**/assets/modelos/agua.glb', route => route.abort());
  await failurePage.goto(base + '/?prato=agua');
  await failurePage.getByText('O modelo 3D não carregou.', { exact: false }).waitFor();
  await failurePage.locator('#ingredients-button').click();
  assert.match(await failurePage.locator('#detail-dialog').innerText(), /água mineral natural/);
  await failurePage.keyboard.press('Escape');
  await failurePage.unroute('**/assets/modelos/agua.glb');
  await failurePage.locator('#preview-message').getByRole('button', { name: 'Tentar novamente' }).click();
  await failurePage.waitForFunction(()=>document.querySelector('#preview-model-rig [data-loaded="true"]')?.dataset.item==='agua');
  await failurePage.close();
  record('Falha de um GLB permite consultar ingredientes e repetir o carregamento.');

  const denied = await browser.newContext({ viewport: { width:390, height:844 } });
  const deniedPage = await denied.newPage();
  await deniedPage.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied for test', 'NotAllowedError'); }; });
  await deniedPage.goto(base);
  await deniedPage.locator('#enter-ar').click();
  await deniedPage.getByRole('heading', { name: 'Vamos resolver isto.' }).waitFor();
  assert.equal(await deniedPage.locator('#ar-overlay').isHidden(), true);
  await deniedPage.getByRole('button', { name:'Continuar a explorar' }).click();
  await deniedPage.waitForFunction(() => !!document.querySelector('#preview-model-rig [data-loaded="true"]'));
  await denied.close();
  record('A recusa da câmara regressa à exploração 3D com mensagem acessível.');

  const card = await context.newPage();
  await card.goto(base + '/carta.html');
  await card.locator('#menu-url').fill('https://example.com/restaurante/');
  assert.equal(await card.locator('#qr-code svg').count(), 1);
  assert.equal(await card.locator('.menu-row').count(), 10);
  await card.emulateMedia({media:'print'});
  await card.pdf({path:'test-results/carta.pdf',printBackground:true,preferCSSPageSize:true});
  record('A carta inclui os dez produtos, o marcador e um QR para o endereço definido.');

  const built = await context.newPage();
  await built.goto(base + '/dist/');
  await built.waitForFunction(()=>!!document.querySelector('#preview-model-rig [data-loaded="true"]'));
  assert.equal(await built.locator('#product-name').innerText(),'Pizza Margherita');
  await built.goto(base + '/dist/carta.html');
  await built.waitForFunction(()=>document.querySelectorAll('.menu-row').length===10);
  await built.close();
  record('O build funciona num subdiretório, incluindo o catálogo, os GLBs e a carta.');

  }
  if (!['ui'].includes(part)) {
  const card = await context.newPage();
  await card.goto(base + '/carta.html');
  // Creates a video with the Hiro marker to simulate the camera.
  const luminance = await card.evaluate(async () => {
    const image = new Image(); image.src = './assets/hiro.png'; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width=640; canvas.height=480;
    const ctx = canvas.getContext('2d'); ctx.fillStyle='white'; ctx.fillRect(0,0,640,480); ctx.drawImage(image,250,170,140,140);
    const rgba = ctx.getImageData(0,0,640,480).data;
    return Array.from({length:640*480}, (_, index) => rgba[index*4]);
  });
  const fixture = resolve(`test-results/hiro-camera-${part}.y4m`);
  const frame = Buffer.concat([Buffer.from(luminance), Buffer.alloc(640*480/2,128)]);
  const frames = [Buffer.from('YUV4MPEG2 W640 H480 F30:1 Ip A1:1 C420jpeg\n')];
  for (let i=0;i<90;i++) frames.push(Buffer.from('FRAME\n'),frame);
  await writeFile(fixture, Buffer.concat(frames));
  await browser.close(); browser = undefined;
  browser = await chromium.launch({...launchOptions,args:[...launchOptions.args,'--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',`--use-file-for-fake-video-capture=${fixture}`]});
  if (runs('ar')) {
  const arContext = await browser.newContext({viewport:{width:390,height:844},permissions:['camera']});
  const arPage = await arContext.newPage();
  arPage.on('pageerror', error => errors.push(error.message));
  await arPage.goto(base);
  for (let cycle=0;cycle<2;cycle++) {
    console.log('AR cycle',cycle+1,'entering');
    await arPage.locator('#enter-ar').click();
    await arPage.waitForFunction(()=>document.querySelector('#tracking-status')?.classList.contains('found'),null,{timeout:30000});
    console.log('AR cycle',cycle+1,'marker found');
    const frame = await (await arPage.locator('#ar-viewport iframe').elementHandle()).contentFrame();
    await frame.waitForFunction(() => !!document.querySelector('#ar-model-rig [data-loaded="true"]'));
    await frame.waitForFunction(() => {
      const video=document.querySelector('video');const canvas=document.querySelector('a-scene canvas');
      return !!video?.videoWidth && Math.abs(canvas.width/canvas.height - video.videoWidth/video.videoHeight) < .02;
    });
    await arPage.locator('#ar-overlay [data-action="next"]').click();
    await frame.waitForFunction(() => document.querySelector('#ar-model-rig [data-loaded="true"]')?.dataset.item === 'hamburguer');
    if (cycle===0) await arPage.screenshot({path:'test-results/ar-hiro.png'});
    const stopped = await arPage.evaluate(() => {
      const doc = document.querySelector('#ar-viewport iframe').contentDocument;
      window.__testCameraTracks = Array.from(doc.querySelectorAll('video')).flatMap(video => video.srcObject?.getTracks() ?? []);
      return window.__testCameraTracks.length;
    });
    assert.ok(stopped > 0);
    await arPage.locator('#exit-ar').click();
    await arPage.waitForFunction(() => document.querySelectorAll('#ar-viewport iframe').length === 0 && window.__testCameraTracks.every(track=>track.readyState==='ended'));
    await arPage.waitForFunction(() => !!document.querySelector('#preview-model-rig [data-loaded="true"]'));
    assert.equal(await arPage.evaluate(()=>AFRAME.scenes.length),1);
    console.log('AR cycle',cycle+1,'camera released');
    await arPage.getByRole('button',{name:'Pizza Margherita, 10,50 €',exact:true}).click();
  }
  await arContext.close();
  record('ARToolKit reconhece o Hiro numa câmara sintética; troca de produto e dois ciclos AR libertam a câmara.');
  }
  for (const section of ['gestos', 'captura']) if (runs(section)) await arFeatures(section);
  }
  assert.deepEqual(errors, [], 'Erros JavaScript inesperados');
  await writeFile(`test-results/browser-results-${part}.json`, JSON.stringify({passed:results, limitations:'Tracking validado com vídeo sintético. Dispositivo físico e utilizadores ainda não testados.'},null,2));
  console.log(`Concluídos ${results.length} cenários de integração.`);
} finally {
  await browser?.close();
  await new Promise(resolve => app.close(resolve));
}
