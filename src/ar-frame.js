import { MenuViewer } from './viewer.js';
import { createARInteractions } from './ar-interactions.js';
const send = (type, data = {}) => parent.postMessage({ namespace: 'mesa-sabor-ar', type, ...data }, location.origin);
let stopped = false;
const viewer = new MenuViewer(document.getElementById('camera-view'), {
  mode: 'ar', onMarker: found => { interactions.setFound(found); send('marker', { found }); },
  onLoading: () => send('loading'), onReady: () => send('loaded'), onError: () => send('model-error'),
});
const interactions = createARInteractions(viewer, send);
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
  if (event.source !== parent || event.origin !== location.origin || event.data?.namespace !== 'mesa-sabor-ar' || stopped) return;
  const { type, item, direction } = event.data;
  if (type === 'show' && /^assets\/modelos\/[a-z0-9-]+\.glb$/.test(item?.model?.path ?? '')) { interactions.setItem(item); viewer.show(item); }
  if (type === 'rotate' && [-1,1].includes(direction)) viewer.rotate(direction);
  if (type === 'zoom' && [-1,1].includes(direction)) viewer.changeZoom(direction);
  if (type === 'reset') viewer.reset();
  if (type === 'capture') interactions.capture();
});
send('ready');
