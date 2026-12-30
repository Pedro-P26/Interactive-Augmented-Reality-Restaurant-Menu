// Controls the camera from the menu page by exchanging messages with the ar.html iframe.
export class ARViewer {
  constructor(host, callbacks) {
    this.callbacks = callbacks; this.cameraReady = false;
    const frame = this.frame = document.createElement('iframe');
    frame.title = 'Câmara e produto em realidade aumentada';
    frame.allow = 'camera; autoplay'; frame.src = new URL('../ar.html', import.meta.url).href;
    this.listener = event => {
      if (event.source !== frame.contentWindow || event.origin !== location.origin || event.data?.namespace !== 'mesa-sabor-ar') return;
      const { type } = event.data;
      if (type === 'ready') { this.ready = true; callbacks.onFrameReady?.(); if (this.item) this.show(this.item, this.heading); }
      if (type === 'camera-ready') { this.cameraReady = true; callbacks.onCameraReady?.(); }
      if (type === 'camera-error') callbacks.onCameraError?.();
      if (type === 'marker') callbacks.onMarker?.(event.data.found);
      if (type === 'loading') callbacks.onLoading?.();
      if (type === 'loaded') callbacks.onReady?.();
      if (type === 'model-error') callbacks.onError?.();
      if (type === 'status') callbacks.onStatus?.(event.data);
      if (type === 'panel') callbacks.onPanel?.(event.data);
      if (type === 'photo') callbacks.onPhoto?.(event.data.blob);
      if (type === 'photo-error') callbacks.onPhotoError?.();
    };
    window.addEventListener('message', this.listener);
    host.append(frame);
  }
  send(type, data = {}) { if (this.ready) this.frame.contentWindow?.postMessage({ namespace: 'mesa-sabor-ar', type, ...data }, location.origin); }
  show(item, heading) { this.item = item; this.heading = heading; this.send('show', { item, heading }); }
  rotate(direction, vertical = 0) { this.send('rotate', { direction, vertical }); }
  togglePanel(open) { this.send('panel', { open }); }
  setSound(enabled) { this.send('sound', { enabled }); }
  setInsets(insets) { this.send('insets', insets); }
  changeZoom(direction) { this.send('zoom', { direction }); }
  reset() { this.send('reset'); }
  capture() { this.send('capture'); }
  stopCamera() { try { this.frame.contentWindow?.stopMenuAR?.(); } catch {} }
  destroy() { this.stopCamera(); window.removeEventListener('message', this.listener); this.frame.remove(); this.ready = false; }
}
