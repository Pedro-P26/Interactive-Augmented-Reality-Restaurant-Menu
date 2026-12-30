import { registerIngredientComponents, screenProjector } from './ar-ingredient-panel.js';

// Distances in pixels: below TAP_DISTANCE is a tap, above it is a drag.
const TAP_DISTANCE = 10;
const TAP_RADIUS = 32;

export function createARInteractions(viewer, send) {
  const THREE = AFRAME.THREE;
  registerIngredientComponents();
  const style = document.createElement('style');
  style.textContent = 'html,body{touch-action:none!important}';
  document.head.append(style);

  const panel = document.createElement('a-entity');
  panel.id = 'ingredient-panel';
  panel.setAttribute('ingredient-panel', '');
  viewer.scene.append(panel);
  const shadow = document.createElement('a-entity');
  shadow.setAttribute('contact-shadow', '');
  shadow.object3D.position.y = .005;
  viewer.marker.append(shadow);

  let item, heading = '', found = false, open = false, selected = -1, points = [], callouts = [], openedAt = 0, animation, lastOcclusion = 0, insets = { top: 0, bottom: 0 };
  const pointers = new Map();
  let pinchDistance = 0, travelled = 0, rotating = false, pinching = false;
  const component = () => panel.components?.['ingredient-panel'];
  const modelReady = () => viewer.entity?.dataset.loaded === 'true';

  function refresh() {
    points.forEach((element, index) => element.setAttribute('ingredient-point', { number: index + 1, selected: index === selected }));
    callouts.forEach((element, index) => element.setAttribute('ingredient-callout', { number: index + 1, text: item.points[index].ingredient, selected: index === selected }));
    if (!item || !open) return;
    const chosen = item.points?.[selected];
    component()?.setContent({
      title: item.name, description: item.description, alsoLabel: heading,
      others: item.ingredients.filter(value => !item.points?.some(point => point.ingredient === value)),
      note: chosen && { ingredient: chosen.ingredient, text: chosen.note },
    });
  }
  function setItem(value, title) {
    item = value; heading = title ?? heading; selected = -1; points = [];
    callouts.forEach(element => element.remove()); callouts = [];
    refresh();
  }

  // Points are children of the model, so they follow its rotation and scale.
  function modelLoaded() {
    const size = viewer.fitSize;
    points = (item.points ?? []).map(({ position: [x, y, z] }, index) => {
      const element = document.createElement('a-entity');
      element.setAttribute('ingredient-point', { number: index + 1, selected: false });
      element.object3D.position.set(x * size.x, y * size.y, z * size.z);
      viewer.entity.append(element);
      return element;
    });
    callouts = points.map(() => {
      const element = document.createElement('a-entity');
      element.object3D.visible = false;
      element.setAttribute('ingredient-callout', '');
      viewer.scene.append(element);
      return element;
    });
    openedAt = performance.now();
    refresh();
  }
  function togglePanel(force) {
    open = force ?? !open;
    if (open) openedAt = performance.now(); else selected = -1;
    refresh();
    send('panel', { open, selected });
  }

  const world = element => element.object3D.getWorldPosition(new THREE.Vector3());
  // Fade the points hidden by the dish itself, casting a ray from the camera to each one.
  function updateOcclusion() {
    const mesh = viewer.entity.getObject3D('mesh');
    if (!mesh) return;
    const origin = viewer.scene.camera.getWorldPosition(new THREE.Vector3());
    for (const element of points) {
      const target = world(element), distance = target.distanceTo(origin);
      const ray = new THREE.Raycaster(origin, target.sub(origin).normalize(), 0, Math.max(0, distance - .15));
      element.components['ingredient-point']?.setHidden(ray.intersectObject(mesh, true).length > 0);
    }
  }
  function frame(time) {
    animation = requestAnimationFrame(frame);
    const board = component(), ready = viewer.scene.camera && viewer.scene.canvas;
    const dishVisible = found && modelReady() && !!ready;
    viewer.holdStill = open;
    if (dishVisible) shadow.components['contact-shadow']?.setSize(viewer.fitSize.x * viewer.zoom, viewer.fitSize.z * viewer.zoom);
    shadow.object3D.visible = modelReady();
    if (!ready || !board) return;
    const projector = screenProjector(viewer.scene);
    board.setVisible(open);
    if (open) {
      if (!board.height) refresh();
      const dish = dishVisible ? dishOnScreen(projector) : null;
      board.place(projector, insets, dish);
      if (dish) placeCallouts(projector, dish, board.screen, time);
    }
    callouts.forEach(element => {
      const visible = open && dishVisible;
      element.object3D.visible = visible;
      if (!visible && element.components['ingredient-callout']) element.components['ingredient-callout'].at = undefined;
    });
    if (!dishVisible) return;
    points.forEach(element => element.components['ingredient-point']?.setCompact(open));
    if (time - lastOcclusion > 300) { lastOcclusion = time; updateOcclusion(); }
  }
  // Bounds of the dish on screen, used to arrange the board and labels around it.
  function dishOnScreen(projector) {
    const centre = viewer.rig.object3D.getWorldPosition(new THREE.Vector3());
    const scale = viewer.rig.object3D.getWorldScale(new THREE.Vector3()).x;
    const { x, y, z } = viewer.fitSize;
    const middle = projector.toScreen(centre);
    let left = Infinity, right = -Infinity, top = Infinity;
    for (const sx of [-.5, .5]) for (const sy of [-.5, .5]) for (const sz of [-.5, .5]) {
      const corner = projector.toScreen(new THREE.Vector3(sx * x, sy * y, sz * z).multiplyScalar(scale)
        .applyQuaternion(viewer.rig.object3D.getWorldQuaternion(new THREE.Quaternion())).add(centre));
      left = Math.min(left, corner.x); right = Math.max(right, corner.x); top = Math.min(top, corner.y);
    }
    return { x: middle.x, depth: middle.depth, left, right, top, width: right - left };
  }
  // Spread the labels over both sides, sorted by height, without overlapping.
  function placeCallouts(projector, dish, board, time) {
    const landscape = innerWidth > innerHeight;
    const scale = Math.max(1, Math.min(1.2, dish.width / 330));
    const growth = viewer.reducedMotion.matches ? 1 : Math.max(.02, Math.min(1, (time - openedAt) / 350));
    const minY = landscape ? insets.top : board.y + board.height / 2 + 10, maxY = innerHeight - insets.bottom - 10;
    const maxX = landscape ? board.x - board.width / 2 : innerWidth;
    const entries = callouts.map((element, index) => ({ component: element.components['ingredient-callout'], point: projector.toScreen(world(points[index])) }))
      .filter(entry => entry.component?.width).sort((a, b) => a.point.x - b.point.x);
    const half = Math.ceil(entries.length / 2);
    for (const [side, group] of [[-1, entries.slice(0, half)], [1, entries.slice(half)]]) {
      group.sort((a, b) => a.point.y - b.point.y);
      const heights = group.map(entry => entry.component.height * scale);
      let y = minY;
      const tops = group.map((entry, index) => { const top = Math.max(y, entry.point.y - heights[index] / 2); y = top + heights[index] + 8; return top; });
      let limit = maxY;
      for (let index = group.length - 1; index >= 0; index--) { tops[index] = Math.min(tops[index], limit - heights[index]); limit = tops[index] - 8; }
      group.forEach((entry, index) => {
        const width = entry.component.width * scale;
        const x = side < 0 ? Math.max(8 + width / 2, dish.left - 16 - width / 2) : Math.min(maxX - 8 - width / 2, dish.right + 16 + width / 2);
        entry.component.place(projector, entry.point, { x, y: tops[index] + heights[index] / 2 }, side, scale, growth);
      });
    }
  }

  function distance() {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  function sendZoom(limit) { send('status', { code: 'zoom', percent: Math.round(viewer.zoom * 100), limit }); }
  function down(event) {
    resumeAudio();
    if (event.button !== 0 || !found) return;
    if (!pointers.size) { travelled = 0; rotating = pinching = false; }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    document.documentElement.setPointerCapture?.(event.pointerId);
    pinchDistance = distance();
    viewer.idlePaused = true;
  }
  // One finger rotates the dish; two fingers zoom by the distance between them.
  function move(event) {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
    travelled += Math.hypot(dx, dy);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size > 1) {
      const next = distance();
      if (pinchDistance > 0) { pinching = true; viewer.setZoom(viewer.zoom * next / pinchDistance); }
      pinchDistance = next;
    } else if (travelled > TAP_DISTANCE && !pinching) {
      if (!rotating) { rotating = true; send('status', { code: 'rotate' }); }
      viewer.drag(dx, dy);
    }
  }
  function up(event) {
    if (!pointers.delete(event.pointerId)) return;
    pinchDistance = distance();
    if (pointers.size) return;
    viewer.idlePaused = false;
    if (pinching) sendZoom(viewer.setZoom(viewer.zoom));
    else if (!rotating && event.type === 'pointerup') tap(event.clientX, event.clientY);
  }
  function tap(x, y) {
    if (!modelReady()) return;
    const projector = screenProjector(viewer.scene);
    let best = !open ? -1 : callouts.findIndex(element => {
      const area = element.components['ingredient-callout']?.screen;
      return area && Math.abs(area.x - x) <= area.width / 2 + 5 && Math.abs(area.y - y) <= area.height / 2 + 5;
    });
    let nearest = best < 0 ? TAP_RADIUS : 0;
    points.forEach((element, index) => {
      const screen = projector.toScreen(world(element)), gap = Math.hypot(screen.x - x, screen.y - y);
      if (gap < nearest) { nearest = gap; best = index; }
    });
    if (best < 0) return;
    selected = selected === best ? -1 : best;
    open = true;
    refresh();
    send('panel', { open, selected });
  }
  function resumeAudio() { const context = THREE.AudioContext?.getContext?.(); if (context?.state === 'suspended') context.resume().catch(() => {}); }

  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  animation = requestAnimationFrame(frame);

  // Merge the camera image and the 3D scene into a single photo.
  function capture() {
    try {
      const video = document.querySelector('#arjs-video');
      const renderer = viewer.scene.renderer, camera = viewer.scene.camera;
      if (!found || !video?.videoWidth || !renderer || !camera) throw new Error('Sem imagem');
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(innerWidth * Math.min(devicePixelRatio, 2));
      canvas.height = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
      const ctx = canvas.getContext('2d');
      ctx.scale(canvas.width / innerWidth, canvas.height / innerHeight);
      const v = video.getBoundingClientRect();
      ctx.drawImage(video, v.left, v.top, v.width, v.height);
      // WebGL does not keep the previous frame, so it is rendered again.
      renderer.render(viewer.scene.object3D, camera);
      const c = renderer.domElement.getBoundingClientRect();
      ctx.drawImage(renderer.domElement, c.left, c.top, c.width, c.height);
      canvas.toBlob(blob => send(blob ? 'photo' : 'photo-error', blob ? { blob } : {}), 'image/png');
      return true;
    } catch { send('photo-error'); return false; }
  }

  return {
    setItem, modelLoaded, togglePanel, sendZoom, capture,
    setInsets({ top = 0, bottom = 0 } = {}) { insets = { top, bottom }; },
    setFound(value) { found = value; if (!value) { pointers.clear(); viewer.idlePaused = false; } },
    destroy() {
      cancelAnimationFrame(animation); style.remove();
      for (const element of [panel, shadow, ...callouts]) if (element.parentNode) element.remove();
      document.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
    },
  };
}
