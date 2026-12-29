export class ARViewer {
  constructor(host, callbacks) {
    this.callbacks = callbacks; this.cameraReady = false;
    const frame = this.frame = document.createElement('iframe');
    frame.title = 'Câmara e produto em realidade aumentada';
    frame.allow = 'camera'; frame.src = new URL('../ar.html', import.meta.url).href;
    this.listener = event => {
      if (event.source !== frame.contentWindow || event.origin !== location.origin || event.data?.namespace !== 'mesa-sabor-ar') return;
      const { type } = event.data;
      if (type === 'ready') { this.ready = true; if (this.item) this.show(this.item); }
      if (type === 'camera-ready') { this.cameraReady = true; callbacks.onCameraReady?.(); }
      if (type === 'camera-error') callbacks.onCameraError?.();
      if (type === 'marker') callbacks.onMarker?.(event.data.found);
      if (type === 'loading') callbacks.onLoading?.();
      if (type === 'loaded') callbacks.onReady?.();
      if (type === 'model-error') callbacks.onError?.();
      if (type === 'photo') callbacks.onPhoto?.(event.data.blob);
      if (type === 'photo-error') callbacks.onPhotoError?.();
    };
    window.addEventListener('message', this.listener);
    host.append(frame);
  }
  send(type, data = {}) { if (this.ready) this.frame.contentWindow?.postMessage({ namespace: 'mesa-sabor-ar', type, ...data }, location.origin); }
  show(item) { this.item = item; this.send('show', { item }); }
  rotate(direction) { this.send('rotate', { direction }); }
  changeZoom(direction) { this.send('zoom', { direction }); }
  reset() { this.send('reset'); }
  capture() { this.send('capture'); }
  stopCamera() { try { this.frame.contentWindow?.stopMenuAR?.(); } catch {} }
  destroy() { this.stopCamera(); window.removeEventListener('message', this.listener); this.frame.remove(); this.ready = false; }
}
