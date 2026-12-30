import { MenuViewer } from './viewer.js';
import { createARInteractions } from './ar-interactions.js';
// The camera runs in an iframe: removing it fully releases AR.js and the camera.
const send = (type, data = {}) => parent.postMessage({ namespace: 'mesa-sabor-ar', type, ...data }, location.origin);
let stopped = false;
const sounds = {};
let soundEnabled = true, lostAt = -Infinity;
const play = name => { if (soundEnabled) sounds[name]?.components.sound?.playSound(); };
// A brief tracking loss does not replay the sound.
function onMarker(found) {
  if (found && performance.now() - lostAt > 1000) play('marcador');
  if (!found) lostAt = performance.now();
  interactions.setFound(found);
  send('marker', { found });
}
const viewer = new MenuViewer(document.getElementById('camera-view'), {
  mode: 'ar', onMarker,
  onLoading: () => send('loading'), onReady: () => { interactions.modelLoaded(); send('loaded'); }, onError: () => send('model-error'),
});
const interactions = createARInteractions(viewer, send);
for (const name of ['marcador', 'troca', 'fotografia']) {
  const entity = sounds[name] = document.createElement('a-entity');
  entity.setAttribute('sound', { src: `url(${new URL(`../assets/sons/${name}.wav`, import.meta.url).href})`, positional: false, volume: .6 });
  viewer.scene.append(entity);
}
let currentItem;
// Align the 3D scene with the camera video, which is cropped to fill the screen.
function fitCameraCanvas() {
  if (stopped || !viewer.scene.renderer) return;
  const video = document.querySelector('#arjs-video');
  if (!video?.videoWidth || !video.videoHeight) return;
  const factor = Math.max(innerWidth / video.videoWidth, innerHeight / video.videoHeight);
  const width = video.videoWidth * factor, height = video.videoHeight * factor;
  const left = (innerWidth - width) / 2, top = (innerHeight - height) / 2;
  viewer.scene.style.setProperty('width', `${width}px`, 'important');
  viewer.scene.style.setProperty('height', `${height}px`, 'important');
  viewer.scene.style.setProperty('left', `${left}px`, 'important');
  viewer.scene.style.setProperty('top', `${top}px`, 'important');
  viewer.scene.renderer.setSize(width, height, false);
  const canvas = viewer.scene.renderer.domElement;
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  video.style.width = `${width}px`; video.style.height = `${height}px`;
  video.style.marginLeft = `${left}px`; video.style.marginTop = `${top}px`;
}
const scheduleFit = () => requestAnimationFrame(fitCameraCanvas);
window.addEventListener('resize', scheduleFit);
window.addEventListener('arjs-video-loaded', () => {
  const video = document.querySelector('#arjs-video');
  video?.addEventListener('loadeddata', scheduleFit, { once: true });
  scheduleFit(); setTimeout(scheduleFit, 100); setTimeout(scheduleFit, 700);
});
function stopCamera() {
  stopped = true;
  interactions.destroy();
  viewer.scene.pause();
  const source = viewer.scene.systems.arjs?._arSession?.arSource;
  const videos = new Set([...document.querySelectorAll('video'), ...(source?.domElement ? [source.domElement] : [])]);
  for (const video of videos) {
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
}
window.stopMenuAR = stopCamera;
window.addEventListener('pagehide', stopCamera);
window.addEventListener('camera-init', () => { if (stopped) stopCamera(); else { send('camera-ready'); scheduleFit(); } });
window.addEventListener('camera-error', () => send('camera-error'));
window.addEventListener('message', event => {
  // Only accept messages from this application.
  if (event.source !== parent || event.origin !== location.origin || event.data?.namespace !== 'mesa-sabor-ar' || stopped) return;
  const { type, item, direction, vertical = 0 } = event.data;
  if (type === 'show' && /^assets\/modelos\/[a-z0-9-]+\.glb$/.test(item?.model?.path ?? '')) {
    if (currentItem && currentItem !== item.id) play('troca');
    currentItem = item.id;
    interactions.setItem(item, event.data.heading); viewer.show(item);
  }
  if (type === 'rotate' && [-1, 0, 1].includes(direction) && [-1, 0, 1].includes(vertical)) { viewer.rotate(direction, vertical); send('status', { code: 'rotate' }); }
  if (type === 'zoom' && [-1, 1].includes(direction)) interactions.sendZoom(viewer.changeZoom(direction));
  if (type === 'reset') { viewer.reset(); send('status', { code: 'reset' }); }
  if (type === 'capture' && interactions.capture()) play('fotografia');
  if (type === 'panel') interactions.togglePanel(event.data.open);
  if (type === 'sound') soundEnabled = event.data.enabled === true;
  if (type === 'insets') interactions.setInsets(event.data);
});
send('ready');
