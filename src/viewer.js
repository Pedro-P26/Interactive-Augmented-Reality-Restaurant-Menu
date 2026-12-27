export class MenuViewer {
  constructor(host) {
    this.yaw = 0;
    this.zoom = 1;
    this.sequence = 0;
    this.scene = document.createElement('a-scene');
    this.scene.setAttribute('embedded', '');
    this.scene.setAttribute('vr-mode-ui', 'enabled: false');
    this.scene.setAttribute('renderer', 'alpha: true; antialias: true');
    this.scene.setAttribute('loading-screen', 'enabled: false');
    this.scene.setAttribute('style', 'width:100%;height:100%;display:block');
    this.rig = document.createElement('a-entity');
    const camera = document.createElement('a-entity');
    camera.setAttribute('camera', 'fov: 40; near: 0.01; far: 100');
    camera.setAttribute('position', '0 2.5 4');
    camera.setAttribute('rotation', '-20 0 0');
    camera.setAttribute('look-controls', 'enabled: false');
    camera.setAttribute('wasd-controls', 'enabled: false');
    const ambient = document.createElement('a-entity');
    ambient.setAttribute('light', 'type: ambient; color: #fffaf0; intensity: 0.75');
    const light = document.createElement('a-entity');
    light.setAttribute('light', 'type: directional; color: #ffffff; intensity: 1');
    light.setAttribute('position', '2 4 3');
    this.scene.append(ambient, light, this.rig, camera);
    this.ready = new Promise(resolve => this.scene.addEventListener('loaded', resolve, { once: true }));
    host.append(this.scene);
  }

  async show(item) {
    const sequence = ++this.sequence;
    await this.ready;
    if (sequence !== this.sequence) return;
    this.rig.replaceChildren();
    this.reset();
    const entity = document.createElement('a-entity');
    entity.addEventListener('model-loaded', () => {
      if (sequence !== this.sequence) return;
      const THREE = AFRAME.THREE;
      const mesh = entity.getObject3D('mesh');
      const parent = mesh.parent;
      parent.remove(mesh);
      if (item.model.rotation) mesh.rotation.set(...item.model.rotation.map(THREE.MathUtils.degToRad));
      mesh.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(mesh);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const largest = Math.max(size.x, size.y, size.z);
      if (largest > 0) {
        const fit = 1.85 / largest;
        mesh.scale.multiplyScalar(fit);
        mesh.position.set(-center.x * fit, -bounds.min.y * fit, -center.z * fit);
      }
      parent.add(mesh);
    }, { once: true });
    this.rig.append(entity);
    entity.setAttribute('gltf-model', new URL('../' + item.model.path, import.meta.url).href);
  }

  applyTransform() {
    this.rig.object3D.rotation.y = this.yaw;
    this.rig.object3D.scale.setScalar(this.zoom);
  }
  rotate(direction) { this.yaw += direction * Math.PI / 6; this.applyTransform(); }
  changeZoom(direction) { this.zoom = Math.max(.65, Math.min(1.6, this.zoom + direction * .15)); this.applyTransform(); }
  reset() { this.yaw = 0; this.zoom = 1; this.applyTransform(); }
}
