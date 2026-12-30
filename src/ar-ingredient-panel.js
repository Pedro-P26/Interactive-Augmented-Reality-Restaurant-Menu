const BRAND = '#713428', INK = '#2e2018', CREAM = '#fff6e6', WHITE = '#fffefa';
const FONT = "'Segoe UI', Roboto, Arial, sans-serif", SERIF = "Georgia, 'Noto Serif', serif";
const BOARD_WIDTH = 300;
const LABEL_MAX_WIDTH = 132;
// Extra resolution to keep text sharp on phone screens.
const DENSITY = 3;

// Text is drawn on a canvas because the A-Frame font may lack some accented characters.
function canvasTexture(canvas) {
  const texture = new AFRAME.THREE.CanvasTexture(canvas);
  texture.colorSpace = AFRAME.THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = AFRAME.THREE.LinearFilter;
  return texture;
}
function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * DENSITY); canvas.height = Math.ceil(height * DENSITY);
  const ctx = canvas.getContext('2d');
  ctx.scale(DENSITY, DENSITY); ctx.textBaseline = 'top';
  return { canvas, ctx };
}
function wrap(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(next).width <= width || !lines.at(-1)) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

function paintWood(ctx, width, height, dark) {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const base = ctx.createLinearGradient(0, 0, width, height);
  const tones = dark ? ['#5b3522', '#452517', '#54301f'] : ['#f3dcb8', '#e6c799', '#efd5ad'];
  tones.forEach((tone, index) => base.addColorStop(index / 2, tone));
  ctx.fillStyle = base; ctx.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y += 3 + random() * 5) {
    ctx.strokeStyle = dark ? `rgba(25,10,4,${.1 + random() * .2})` : `rgba(120,70,25,${.08 + random() * .14})`;
    ctx.lineWidth = .5 + random() * 1.2;
    const bend = (random() - .5) * 9;
    ctx.beginPath(); ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * .3, y + bend, width * .65, y - bend, width, y + bend / 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff40'; ctx.fillRect(0, 0, width, 1.5);
  ctx.fillStyle = '#00000050'; ctx.fillRect(0, height - 2, width, 2);
}

function layoutBoard(ctx, { title, description, alsoLabel, others, note }, paint) {
  const pad = 17, inner = BOARD_WIDTH - pad * 2;
  let y = 14;
  const block = (text, font, color, lineHeight) => {
    ctx.font = font;
    for (const line of wrap(ctx, text, inner)) {
      if (paint) { ctx.fillStyle = color; ctx.fillText(line, pad, y); }
      y += lineHeight;
    }
  };
  block(title, `600 21px ${SERIF}`, CREAM, 25);
  y += 3;
  if (note) {
    block(note.ingredient, `700 15px ${FONT}`, '#ffd08a', 20);
    block(note.text, `15px ${FONT}`, WHITE, 20);
  } else {
    block(description, `14px ${FONT}`, CREAM, 19);
    if (others.length) { y += 5; block(`${alsoLabel} ${others.join(', ')}`, `14px ${FONT}`, '#ffd08a', 19); }
  }
  return y + 12;
}

export const canvasRect = scene => scene.canvas.getBoundingClientRect();

// Convert between 3D scene positions and screen pixels.
export function screenProjector(scene) {
  const THREE = AFRAME.THREE, camera = scene.camera, rect = canvasRect(scene);
  const view = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  // AR.js changes the projection matrix directly, so its inverse is computed here.
  const inverse = new THREE.Matrix4().copy(camera.projectionMatrix).invert();
  return {
    quaternion: camera.getWorldQuaternion(new THREE.Quaternion()),
    defaultDepth: new THREE.Vector3(0, 0, -2).applyMatrix4(camera.projectionMatrix).z,
    toScreen(world) {
      const ndc = world.clone().applyMatrix4(view).applyMatrix4(camera.projectionMatrix);
      return { x: rect.left + (ndc.x + 1) * rect.width / 2, y: rect.top + (1 - ndc.y) * rect.height / 2, depth: ndc.z };
    },
    toWorld: (x, y, depth) => new THREE.Vector3((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2, depth)
      .applyMatrix4(inverse).applyMatrix4(camera.matrixWorld),
  };
}

export function registerIngredientComponents() {
  const THREE = AFRAME.THREE;
  // No depth test: the information is never hidden behind the dish.
  const overlay = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false };

  function createPlate(edge, order) {
    const side = shade => new THREE.MeshBasicMaterial({ ...overlay, color: new THREE.Color(edge).multiplyScalar(shade) });
    const front = new THREE.MeshBasicMaterial(overlay);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [side(.8), side(.8), side(1.15), side(.55), front, side(.5)]);
    mesh.renderOrder = order; mesh.frustumCulled = false;
    return mesh;
  }
  function setFront(mesh, canvas) {
    const front = mesh.material[4];
    front.map?.dispose(); front.map = canvasTexture(canvas); front.needsUpdate = true;
  }
  function disposePlate(mesh) {
    for (const material of mesh.material) { material.map?.dispose(); material.dispose(); }
    mesh.geometry.dispose();
  }
  function placePlate(object, projector, { x, y, width, height, depth }, tilt, thickness) {
    const origin = projector.toWorld(x, y, depth);
    const unit = projector.toWorld(x + 100, y, depth).distanceTo(origin) / 100;
    object.position.copy(origin);
    object.quaternion.copy(projector.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], tilt[1], 0)));
    object.scale.set(width * unit, height * unit, thickness * unit);
  }
  // Gradual approach that smooths out marker jitter.
  const follow = (previous, next) => previous === undefined ? next : previous + (next - previous) * .22;

  // Board with the description, placed behind the dish and kept inside the free screen area.
  AFRAME.registerComponent('ingredient-panel', {
    init() {
      this.el.object3D.visible = false;
      this.mesh = createPlate('#5b3522', 20);
      this.el.setObject3D('mesh', this.mesh);
    },
    setContent(content) {
      this.height = Math.ceil(layoutBoard(createCanvas(BOARD_WIDTH, 10).ctx, content, false));
      const { canvas, ctx } = createCanvas(BOARD_WIDTH, this.height);
      paintWood(ctx, BOARD_WIDTH, this.height, true);
      layoutBoard(ctx, content, true);
      setFront(this.mesh, canvas);
    },
    place(projector, insets, dish) {
      if (!this.height) return;
      const landscape = innerWidth > innerHeight;
      const free = Math.max(80, innerHeight - insets.top - insets.bottom - 12);
      const available = (landscape ? innerWidth * .42 : innerWidth) - 32;
      const wanted = Math.max(280, Math.min(400, dish ? dish.width : 330));
      const scale = Math.min(Math.min(wanted, available) / BOARD_WIDTH, free * (landscape ? 1 : .45) / this.height);
      const width = BOARD_WIDTH * scale, height = this.height * scale;
      const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));
      const x = landscape ? innerWidth - 16 - width / 2 : clamp(dish ? dish.x : innerWidth / 2, 16 + width / 2, innerWidth - 16 - width / 2);
      const y = clamp(dish ? dish.top - height / 2 - 18 : Infinity, insets.top + 6 + height / 2, innerHeight - insets.bottom - 8 - height / 2);
      this.at = { x: follow(this.at?.x, x), y: follow(this.at?.y, y) };
      this.screen = { ...this.at, width, height };
      placePlate(this.el.object3D, projector, { ...this.screen, depth: dish?.depth ?? projector.defaultDepth }, [-.1, .05], 14);
    },
    setVisible(value) { if (!value) this.at = undefined; this.el.object3D.visible = value; },
    remove() { disposePlate(this.mesh); this.el.removeObject3D('mesh'); },
  });

  // Ingredient label, with a line to its point on the dish.
  AFRAME.registerComponent('ingredient-callout', {
    schema: { number: { type: 'int' }, text: { default: '' }, selected: { default: false } },
    init() {
      this.plate = createPlate('#c79a62', 16);
      this.line = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshBasicMaterial({ ...overlay, color: CREAM }));
      this.line.renderOrder = 8; this.line.frustumCulled = false;
      this.el.setObject3D('plate', this.plate); this.el.setObject3D('line', this.line);
    },
    update() {
      const { number, text, selected } = this.data;
      const measure = createCanvas(10, 10).ctx; measure.font = `600 14px ${FONT}`;
      const lines = wrap(measure, text, LABEL_MAX_WIDTH - 40);
      this.width = Math.ceil(Math.max(...lines.map(line => measure.measureText(line).width)) + 40);
      this.height = Math.max(34, lines.length * 17 + 14);
      const { canvas, ctx } = createCanvas(this.width, this.height);
      paintWood(ctx, this.width, this.height, selected);
      ctx.fillStyle = selected ? '#ffd08a' : BRAND;
      ctx.beginPath(); ctx.arc(17, this.height / 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.font = `700 13px ${FONT}`; ctx.fillStyle = selected ? INK : WHITE;
      ctx.fillText(String(number), 17, this.height / 2 + .5);
      ctx.textAlign = 'left'; ctx.font = `600 14px ${FONT}`; ctx.fillStyle = selected ? WHITE : INK;
      lines.forEach((line, index) => ctx.fillText(line, 33, this.height / 2 + (index - (lines.length - 1) / 2) * 17 + .5));
      setFront(this.plate, canvas);
      this.line.material.color.set(selected ? '#ffd08a' : CREAM);
    },
    place(projector, point, target, side, scale, growth) {
      const from = this.at ?? { x: point.x, y: point.y };
      this.at = { x: follow(from.x, target.x), y: follow(from.y, target.y) };
      const width = this.width * scale, height = this.height * scale;
      this.screen = { ...this.at, width, height };
      placePlate(this.plate, projector, { ...this.at, width: width * growth, height: height * growth, depth: point.depth }, [0, side * -.16], 8);
      const start = projector.toWorld(point.x, point.y, point.depth);
      const end = projector.toWorld(this.at.x - side * width * growth / 2, this.at.y, point.depth);
      const direction = end.clone().sub(start), length = direction.length();
      const unit = projector.toWorld(point.x + 100, point.y, point.depth).distanceTo(start) / 100;
      this.line.visible = length > 1e-5;
      if (!this.line.visible) return;
      this.line.position.copy(start).addScaledVector(direction, .5);
      this.line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      this.line.scale.set(unit * 1.2, length, unit * 1.2);
    },
    remove() {
      disposePlate(this.plate); this.line.geometry.dispose(); this.line.material.dispose();
      this.el.removeObject3D('plate'); this.el.removeObject3D('line');
    },
  });

  // Numbered point attached to the dish.
  AFRAME.registerComponent('ingredient-point', {
    schema: { number: { type: 'int' }, selected: { default: false } },
    init() {
      this.sprite = new THREE.Sprite(new THREE.SpriteMaterial(overlay));
      this.sprite.renderOrder = 10;
      this.el.setObject3D('mesh', this.sprite);
    },
    update() {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = this.data.selected ? '#ffd08a' : BRAND;
      ctx.strokeStyle = WHITE; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = this.data.selected ? INK : WHITE;
      ctx.font = `700 62px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(this.data.number), 64, 68);
      this.sprite.material.map?.dispose();
      this.sprite.material.map = canvasTexture(canvas);
      this.sprite.material.needsUpdate = true;
    },
    setHidden(value) { this.sprite.material.opacity = value ? .3 : 1; },
    setCompact(value) { this.sprite.scale.setScalar(value ? .1 : .19); },
    remove() { this.sprite.material.map?.dispose(); this.sprite.material.dispose(); this.el.removeObject3D('mesh'); },
  });

  // Shadow on the table, under the dish.
  AFRAME.registerComponent('contact-shadow', {
    init() {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(64, 64, 20, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(20,10,5,.55)'); gradient.addColorStop(.6, 'rgba(20,10,5,.28)'); gradient.addColorStop(1, 'rgba(20,10,5,0)');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTexture(canvas), transparent: true, depthWrite: false }));
      this.mesh.rotation.x = -Math.PI / 2;
      this.el.setObject3D('mesh', this.mesh);
    },
    setSize(x, z) { this.el.object3D.scale.set(x * 1.35, 1, z * 1.35); },
    remove() { this.mesh.material.map.dispose(); this.mesh.material.dispose(); this.mesh.geometry.dispose(); this.el.removeObject3D('mesh'); },
  });
}
