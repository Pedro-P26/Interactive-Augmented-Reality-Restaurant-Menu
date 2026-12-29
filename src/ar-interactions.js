export function createARInteractions(viewer, send) {
  const layer = document.createElement('div');
  layer.className = 'ar-points';
  document.body.append(layer);
  const style = document.createElement('style');
  style.textContent = `html,body{touch-action:none!important}.ar-points{position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden}.ar-point{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;border:0;background:#713428;color:white;border-radius:20px;min-width:36px;min-height:36px;padding:4px 10px;font:600 13px system-ui;box-shadow:0 2px 8px #0006;white-space:nowrap;touch-action:manipulation}.ar-point[aria-pressed=false]{width:36px;padding:0}.ar-point:focus-visible{outline:3px solid white}`;
  document.head.append(style);
  style.textContent += `@keyframes ingredient-pulse{0%,100%{transform:translate(-50%,-50%) scale(1);box-shadow:0 2px 8px #0006}50%{transform:translate(-50%,-50%) scale(1.12);box-shadow:0 0 0 7px #fff8,0 2px 8px #0006}}.ar-point[aria-pressed=true]{animation:ingredient-pulse 1.4s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.ar-point[aria-pressed=true]{animation:none}}`;
  let item, found = false, active = -1, buttons = [], animation;
  const pointers = new Map();
  let pinchDistance = 0;
  function setItem(value) {
    item = value; active = -1; layer.replaceChildren(); buttons = [];
    for (const [index, ingredient] of (value.ingredients ?? []).slice(0, 3).entries()) {
      const button = document.createElement('button');
      button.className = 'ar-point'; button.type = 'button';
      button.setAttribute('aria-label', `Ingrediente: ${ingredient}`);
      button.addEventListener('click', () => { active = active === index ? -1 : index; refreshLabels(); });
      layer.append(button); buttons.push(button);
    }
    refreshLabels();
  }
  function refreshLabels() {
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(active === index));
      button.textContent = active === index ? item.ingredients[index] : String(index + 1);
    });
  }
  function project() {
    animation = requestAnimationFrame(project);
    const THREE = window.AFRAME?.THREE;
    const size = viewer.fitSize, camera = viewer.scene.camera;
    const visible = found && viewer.entity?.dataset.loaded === 'true' && size && camera && THREE;
    layer.style.display = visible ? '' : 'none';
    if (!visible) return;
    const positions = [[-.32, .8, .18], [.32, .85, .12], [0, 1.1, -.22]];
    buttons.forEach((button, index) => {
      const [x,y,z] = positions[index];
      const point = viewer.rig.object3D.localToWorld(new THREE.Vector3(x * size.x, y * size.y + .04, z * size.z)).project(camera);
      button.hidden = point.z < -1 || point.z > 1 || Math.abs(point.x) > .95 || Math.abs(point.y) > .95;
      button.style.left = `${(point.x + 1) * innerWidth / 2}px`;
      button.style.top = `${(1 - point.y) * innerHeight / 2}px`;
    });
  }
  function distance() {
    const [a,b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x-b.x, a.y-b.y) : 0;
  }
  function down(event) {
    if (event.target.closest('button') || event.button !== 0 || !found) return;
    viewer.userInteraction();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    document.documentElement.setPointerCapture?.(event.pointerId);
    pinchDistance = distance();
  }
  function move(event) {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    viewer.userInteraction();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) viewer.yaw += (event.clientX - previous.x) * .009;
    else {
      const next = distance();
      if (pinchDistance > 0) viewer.zoom = Math.max(.65, Math.min(1.6, viewer.zoom * next / pinchDistance));
      pinchDistance = next;
    }
    viewer.applyTransform();
  }
  function up(event) { pointers.delete(event.pointerId); pinchDistance = distance(); }
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  animation = requestAnimationFrame(project);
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
      renderer.render(viewer.scene.object3D, camera);
      const c = renderer.domElement.getBoundingClientRect();
      ctx.drawImage(renderer.domElement, c.left, c.top, c.width, c.height);
      canvas.toBlob(blob => send(blob ? 'photo' : 'photo-error', blob ? { blob } : {}), 'image/png');
    } catch { send('photo-error'); }
  }
  return { setItem, setFound(value) { found = value; if (!value) pointers.clear(); }, capture,
    destroy() { cancelAnimationFrame(animation); layer.remove(); style.remove();
      document.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); } };
}
