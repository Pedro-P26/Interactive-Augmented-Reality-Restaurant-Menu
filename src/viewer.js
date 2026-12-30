function disposeObject(object) {
  const disposed = new Set();
  object?.traverse(child => {
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material || disposed.has(material)) continue;
      for (const value of Object.values(material)) if (value?.isTexture && !disposed.has(value)) { value.dispose(); disposed.add(value); }
      material.dispose(); disposed.add(material);
    }
  });
}

const ZOOM_MIN = .65, ZOOM_MAX = 1.6;

// A-Frame scene for one dish, used by the 3D preview and by the camera view (mode 'ar').
export class MenuViewer {
  constructor(host, { mode = 'preview', onLoading, onReady, onError, onMarker } = {}) {
    this.host = host; this.mode = mode; this.callbacks = { onLoading, onReady, onError, onMarker };
    this.zoom = 1; this.sequence = 0; this.destroyed = false;
    // A quaternion allows rotation in any direction without gimbal lock.
    this.orientation = new AFRAME.THREE.Quaternion();
    this.userRotated = false;
    this.markerFound = false;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scene = this.scene = document.createElement('a-scene');
    scene.setAttribute('embedded', '');
    scene.setAttribute('vr-mode-ui', 'enabled: false');
    scene.setAttribute('xr-mode-ui', 'enabled: false');
    scene.setAttribute('device-orientation-permission-ui', 'enabled: false');
    scene.setAttribute('renderer', 'alpha: true; antialias: true; colorManagement: true; precision: high');
    scene.setAttribute('loading-screen', 'enabled: false');
    scene.setAttribute('inspector', 'url: ');
    scene.setAttribute('keyboard-shortcuts', 'enterVR: false; exitVR: false');
    scene.setAttribute('aria-hidden', 'true');
    const ambient = document.createElement('a-entity');
    ambient.setAttribute('light', 'type: ambient; color: #fffaf0; intensity: 0.75');
    const light = document.createElement('a-entity');
    light.setAttribute('light', 'type: directional; color: #ffffff; intensity: 1');
    light.setAttribute('position', '2 4 3');
    scene.append(ambient, light);
    const camera = this.camera = document.createElement('a-entity');
    camera.setAttribute('camera', 'fov: 40; near: 0.01; far: 100');
    camera.setAttribute('look-controls', 'enabled: false');
    camera.setAttribute('wasd-controls', 'enabled: false');
    this.rig = document.createElement('a-entity');
    this.rig.id = mode + '-model-rig';
    if (mode === 'ar') {
      const calibration = new URL('../vendor/camera_para.dat', import.meta.url).href;
      scene.setAttribute('arjs', `sourceType: webcam; debugUIEnabled: false; trackingMethod: best; cameraParametersUrl: ${calibration}; detectionMode: mono; maxDetectionRate: 30; sourceWidth: 640; sourceHeight: 480;`);
      const marker = this.marker = document.createElement('a-marker');
      marker.setAttribute('type', 'pattern');
      marker.setAttribute('url', new URL('../vendor/patt.hiro', import.meta.url).href);
      marker.setAttribute('smooth', 'true');
      marker.setAttribute('smoothCount', '5');
      marker.setAttribute('smoothTolerance', '0.01');
      marker.setAttribute('smoothThreshold', '2');
      marker.setAttribute('size', '1');
      marker.setAttribute('emitevents', 'true');
      marker.addEventListener('markerFound', () => {
        this.markerFound = true;
        this.enterARModel();
        onMarker?.(true);
      });
      marker.addEventListener('markerLost', () => {
        this.markerFound = false;
        if (this.entity) {
          this.entity.removeAttribute('animation__entry');
          this.entity.object3D.scale.setScalar(1);
          this.entity.object3D.position.y = 0;
        }
        onMarker?.(false);
      });
      marker.append(this.rig); scene.append(marker);
    } else {
      camera.setAttribute('position', '0 1.65 3.9');
      camera.setAttribute('rotation', '-18 0 0');
      scene.append(this.rig);
    }
    scene.append(camera);
    this.bodyStyle = document.body.getAttribute('style');
    this.sceneReady = new Promise(resolve => scene.addEventListener('loaded', resolve, { once: true }));
    host.append(scene);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.onDown = event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      host.setPointerCapture?.(event.pointerId);
    };
    this.onMove = event => {
      if (!this.pointer || this.pointer.id !== event.pointerId) return;
      this.drag(event.clientX - this.pointer.x, event.clientY - this.pointer.y);
      this.pointer.x = event.clientX; this.pointer.y = event.clientY;
    };
    this.onUp = () => { this.pointer = null; };
    if (mode === 'preview') {
      host.addEventListener('pointerdown', this.onDown);
      host.addEventListener('pointermove', this.onMove);
      host.addEventListener('pointerup', this.onUp);
      host.addEventListener('pointercancel', this.onUp);
    }
    this.sceneReady.then(() => this.resize());
    if (mode === 'ar') this.motionFrame = requestAnimationFrame(time => this.animateAR(time));
  }

  // Entry animation played when the marker is found.
  enterARModel() {
    if (this.mode !== 'ar' || !this.markerFound || this.entity?.dataset.loaded !== 'true') return;
    this.entity.removeAttribute('animation__exit');
    this.entity.removeAttribute('animation__entry');
    this.entity.object3D.scale.setScalar(1);
    if (!this.reducedMotion.matches) {
      this.entity.setAttribute('animation__entry', 'property: scale; from: 0.05 0.05 0.05; to: 1 1 1; dur: 550; easing: easeOutCubic');
    }
    this.motionTime = 0;
    this.lastMotionFrame = undefined;
  }

  animateAR(time) {
    if (this.destroyed) return;
    this.motionFrame = requestAnimationFrame(next => this.animateAR(next));
    const delta = this.lastMotionFrame === undefined ? 0 : Math.min((time - this.lastMotionFrame) / 1000, .05);
    this.lastMotionFrame = time;
    if (!this.markerFound || this.entity?.dataset.loaded !== 'true' || this.reducedMotion.matches) return;
    this.motionTime = (this.motionTime ?? 0) + delta;
    this.entity.object3D.position.y = .035 * (1 - Math.cos(this.motionTime * Math.PI / 1.8)) / 2;
    // The dish only spins by itself until the user rotates it or reads the ingredients.
    if (this.userRotated || this.idlePaused || this.holdStill) return;
    const THREE = AFRAME.THREE;
    this.orientation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), delta * Math.PI / 12));
    this.applyTransform();
  }

  resize() {
    if (this.destroyed || !this.scene.renderer || !this.scene.camera || this.mode === 'ar') return;
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.scene.renderer.setSize(width, height, false);
    this.scene.camera.aspect = width / height;
    this.scene.camera.updateProjectionMatrix();
    this.fitCamera();
  }

  fitCamera() {
    if (this.mode !== 'preview' || !this.fitSize || !this.scene.camera) return;
    const { width, height } = this.host.getBoundingClientRect();
    const aspect = width / height;
    const halfFov = Math.atan(Math.tan(Math.PI / 9) * Math.min(1, aspect));
    const distance = this.fitSize.length() * .5 / Math.sin(halfFov) * 1.12;
    const centerY = this.fitSize.y * .5 + .04;
    this.camera.setAttribute('position', `0 ${centerY + distance * .5} ${distance * .8660254}`);
    this.camera.setAttribute('rotation', '-30 0 0');
  }

  async show(item) {
    const sequence = ++this.sequence;
    this.itemId = item.id;
    this.callbacks.onLoading?.();
    await this.sceneReady;
    if (this.destroyed || sequence !== this.sequence) return;
    if (this.mode === 'ar' && this.markerFound && this.entity?.dataset.loaded === 'true' && !this.reducedMotion.matches) {
      this.entity.removeAttribute('animation__entry');
      this.entity.setAttribute('animation__exit', 'property: scale; to: 0.05 0.05 0.05; dur: 220; easing: easeInCubic');
      await new Promise(resolve => setTimeout(resolve, 220));
      if (this.destroyed || sequence !== this.sequence) return;
    }
    this.reset();
    if (this.entity) {
      disposeObject(this.entity.getObject3D('mesh'));
      this.entity.remove();
    }
    const entity = this.entity = document.createElement('a-entity');
    entity.dataset.item = item.id;
    let timeout;
    const failed = () => {
      if (sequence !== this.sequence || this.destroyed) return;
      clearTimeout(timeout);
      this.callbacks.onError?.(new Error('Não foi possível carregar o modelo 3D.'));
    };
    entity.addEventListener('model-loaded', () => {
      clearTimeout(timeout);
      const mesh = entity.getObject3D('mesh');
      if (this.destroyed || sequence !== this.sequence) { disposeObject(mesh); return; }
      const THREE = AFRAME.THREE;
      const parent = mesh.parent;
      parent.remove(mesh);
      if (item.model.rotation) mesh.rotation.set(...item.model.rotation.map(angle => THREE.MathUtils.degToRad(angle)));
      mesh.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(mesh);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const largest = Math.max(size.x, size.y, size.z);
      if (!Number.isFinite(largest) || largest <= 0) { parent.add(mesh); failed(); return; }
      // Normalise the model: same size for every dish, centred on the origin so it rotates around itself.
      const fit = (this.mode === 'ar' ? 1.7 : 1.85) / largest;
      mesh.scale.multiplyScalar(fit);
      mesh.position.x -= center.x * fit;
      mesh.position.y -= center.y * fit;
      mesh.position.z -= center.z * fit;
      parent.add(mesh);
      this.fitSize = size.multiplyScalar(fit);
      this.fitCamera();
      this.applyTransform();
      mesh.updateMatrixWorld(true);
      entity.dataset.loaded = 'true';
      if (this.mode === 'ar') this.enterARModel();
      this.callbacks.onReady?.();
    }, { once: true });
    entity.addEventListener('model-error', failed, { once: true });
    timeout = setTimeout(failed, 30000);
    this.rig.append(entity);
    entity.setAttribute('gltf-model', new URL('../' + item.model.path, import.meta.url).href);
  }

  applyTransform() {
    const rig = this.rig.object3D;
    rig.quaternion.copy(this.orientation);
    rig.scale.setScalar(this.zoom);
    // Keep the base of the dish resting on the menu while zooming.
    rig.position.y = (this.mode === 'ar' ? .02 : .04) + (this.fitSize?.y ?? 0) * this.zoom / 2;
  }
  // Rotate around the screen axes (in radians) so the dish follows the finger.
  rotateView(horizontal, vertical) {
    const THREE = AFRAME.THREE;
    const camera = this.scene.camera;
    if (!camera) return;
    this.userRotated = true;
    const toParent = this.rig.object3D.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
      .multiply(camera.getWorldQuaternion(new THREE.Quaternion()));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(toParent);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(toParent);
    const turn = new THREE.Quaternion().setFromAxisAngle(up, horizontal)
      .multiply(new THREE.Quaternion().setFromAxisAngle(right, vertical));
    this.orientation.premultiply(turn).normalize();
    this.applyTransform();
  }
  drag(dx, dy) { this.rotateView(dx * .009, dy * .009); }
  rotate(horizontal, vertical = 0) { this.rotateView(horizontal * Math.PI / 6, vertical * Math.PI / 6); }
  // Returns 'min' or 'max' when the size reaches its limit.
  setZoom(value) {
    this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, value));
    this.applyTransform();
    return this.zoom === ZOOM_MIN ? 'min' : this.zoom === ZOOM_MAX ? 'max' : null;
  }
  changeZoom(direction) { return this.setZoom(this.zoom + direction * .15); }
  reset() { this.orientation.identity(); this.userRotated = false; this.zoom = 1; this.applyTransform(); }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true; ++this.sequence;
    cancelAnimationFrame(this.motionFrame);
    this.resizeObserver.disconnect();
    this.host.removeEventListener('pointerdown', this.onDown);
    this.host.removeEventListener('pointermove', this.onMove);
    this.host.removeEventListener('pointerup', this.onUp);
    this.host.removeEventListener('pointercancel', this.onUp);
    disposeObject(this.entity?.getObject3D('mesh'));
    this.scene.pause();
    if (this.mode === 'ar') {
      for (const video of document.querySelectorAll('video#arjs-video, video.arjs-video')) {
        video.srcObject?.getTracks().forEach(track => track.stop());
        video.srcObject = null; video.remove();
      }
      const session = this.scene.systems.arjs?._arSession;
      session?.arContext?.arController?.dispose?.();
      if (this.bodyStyle === null) document.body.removeAttribute('style'); else document.body.setAttribute('style', this.bodyStyle);
    }
    this.scene.renderer?.dispose();
    this.scene.remove();
  }
}
