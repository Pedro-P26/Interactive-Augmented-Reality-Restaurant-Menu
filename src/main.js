import { validateMenu, euro, itemsInCategory, adjacentItem, categoryName, initialItem } from './catalog.js';
import { MenuViewer } from './viewer.js';
import { ARViewer } from './ar-viewer.js';
import { isNativeApp, connectAndroidLifecycle } from './mobile.js';
import { getLanguage, initLanguage, t } from './i18n.js';
import { localizeMenu } from './menu-translations.js';

const $ = selector => document.querySelector(selector);
const elements = {
  shell: $('#app-shell'), overlay: $('#ar-overlay'), categories: $('#categories'), list: $('#product-list'),
  previewMessage: $('#preview-message'), dialog: $('#detail-dialog'), dialogBody: $('#dialog-body'),
};
let menu, sourceMenu, selected, previewViewer, arViewer, mode = 'preview', startingAR = false, cameraTimer;
let speechButton, dialogTrigger;
initLanguage();
window.addEventListener('menulanguagechange', () => {
  if (!sourceMenu) return;
  speechSynthesisSafeCancel();
  const id = selected.id;
  menu = localizeMenu(sourceMenu);
  selected = menu.items.find(item => item.id === id);
  elements.categories.querySelectorAll('button').forEach(button => {
    button.textContent = categoryName(menu, button.dataset.category);
  });
  render();
  if (mode === 'ar') arViewer?.show(selected);
});
const announce = text => { $('#announcement').textContent = text; };

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function message(element, text, { loading = false, retry } = {}) {
  element.replaceChildren();
  element.hidden = !text;
  if (!text) return;
  if (loading) element.append(node('span', 'spinner'));
  element.append(node('span', '', text));
  if (retry) {
    const button = node('button', 'text-button', t('retry'));
    button.addEventListener('click', retry); element.append(button);
  }
}
function createPreview() {
  previewViewer = new MenuViewer($('#preview-viewport'), {
    onLoading: () => message(elements.previewMessage, t('loadingDish'), { loading: true }),
    onReady: () => message(elements.previewMessage, ''),
    onError: () => message(elements.previewMessage, t('previewError'), { retry: () => previewViewer.show(selected) }),
  });
  previewViewer.show(selected);
}
function updateHistory() {
  const url = new URL(location.href);
  url.searchParams.set('prato', selected.id);
  history.replaceState(null, '', url.pathname + url.search + url.hash);
}
function render() {
  const category = categoryName(menu, selected.categoryId);
  const sameCategory = itemsInCategory(menu, selected.categoryId);
  const index = menu.items.findIndex(item => item.id === selected.id);
  $('#product-category').textContent = category;
  $('#product-index').textContent = `${String(index + 1).padStart(2, '0')} / ${menu.items.length}`;
  $('#product-name').textContent = selected.name;
  $('#product-description').textContent = selected.description;
  $('#product-price').textContent = euro(selected.price);
  $('#ingredient-summary').textContent = selected.ingredients.slice(0, 3).join(' · ') + (selected.ingredients.length > 3 ? '…' : '');
  $('#menu-count').textContent = t('choices')(sameCategory.length);
  $('#ar-product-name').textContent = selected.name;
  $('#ar-category').textContent = category;
  $('#ar-price').textContent = euro(selected.price);
  $('#ar-index').textContent = `${index + 1} ${t('of')} ${menu.items.length}`;
  const choices = $('#ar-choices');
  const previousScroll = choices.scrollLeft;
  choices.replaceChildren();
  for (const item of menu.items) {
    const choice = node('button', 'ar-choice');
    choice.type = 'button'; choice.setAttribute('aria-pressed', String(item.id === selected.id));
    const image = new Image(); image.src = item.image; image.alt = '';
    choice.append(image, node('span', '', item.name));
    choice.addEventListener('click', () => select(item));
    choices.append(choice);
  }
  choices.scrollLeft = previousScroll;
  const currentChoice = choices.querySelector('[aria-pressed=true]');
  if (currentChoice) choices.scrollLeft = Math.max(0, currentChoice.offsetLeft - choices.offsetLeft - 8);
  for (const button of elements.categories.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === selected.categoryId));
  elements.list.replaceChildren();
  for (const item of sameCategory) {
    const button = node('button', 'product-card');
    button.dataset.item = item.id;
    button.setAttribute('aria-pressed', String(item.id === selected.id));
    button.setAttribute('aria-label', `${item.name}, ${euro(item.price)}`);
    const picture = node('div', 'product-picture');
    const image = new Image();
    image.src = item.image; image.alt = ''; image.width = 224; image.height = 160;
    image.loading = 'lazy';
    image.addEventListener('error', () => { picture.replaceChildren(node('span', 'picture-fallback', 'M&S')); }, { once: true });
    picture.append(image);
    const info = node('span', 'product-card-info');
    info.append(node('strong', '', item.name), node('span', '', euro(item.price)));
    button.append(picture, info, node('span', 'selected-check', item.id === selected.id ? '✓' : '↗'));
    button.addEventListener('click', () => select(item));
    elements.list.append(button);
  }
  $('#navigation-dots').replaceChildren(...menu.items.map(item => {
    const dot = node('span'); if (item.id === selected.id) dot.className = 'active'; return dot;
  }));
}
function select(item) {
  if (!item || selected.id === item.id) return;
  selected = item;
  speechSynthesisSafeCancel();
  render(); updateHistory();
  (mode === 'ar' ? arViewer : previewViewer)?.show(item);
  announce(`${item.name}, ${euro(item.price)}`);
}

function openDialog(kind, title, trigger) {
  speechSynthesisSafeCancel();
  dialogTrigger = trigger ?? document.activeElement;
  $('#dialog-eyebrow').textContent = kind;
  elements.dialogBody.replaceChildren(node('h2', '', title));
  elements.dialogBody.firstElementChild.id = 'dialog-title';
  if (!elements.dialog.open) elements.dialog.showModal();
}
function closeDialog() { elements.dialog.close(); }
function showIngredients(trigger) {
  openDialog(t('discover'), selected.name, trigger);
  elements.dialogBody.append(node('p', 'dialog-description', selected.description));
  const list = node('ul', 'ingredient-list');
  for (const ingredient of selected.ingredients) list.append(node('li', '', ingredient));
  elements.dialogBody.append(node('h3', '', t('ingredients')), list);
  if ('speechSynthesis' in window) {
    speechButton = node('button', 'button secondary', t('listen'));
    speechButton.addEventListener('click', () => {
      if (speechSynthesis.speaking) { speechSynthesisSafeCancel(); return; }
      const utterance = new SpeechSynthesisUtterance(`${selected.name}. ${selected.description} ${t('ingredients')}: ${selected.ingredients.join(', ')}.`);
      utterance.lang = getLanguage() === 'pt' ? 'pt-PT' : 'en-GB'; utterance.rate = .95;
      const voice = speechSynthesis.getVoices().find(voice => voice.lang === utterance.lang);
      if (voice) utterance.voice = voice;
      speechButton.textContent = t('stop');
      utterance.onend = utterance.onerror = () => { speechButton.textContent = t('listen'); };
      speechSynthesis.speak(utterance);
    });
    elements.dialogBody.append(speechButton);
  }
}
function speechSynthesisSafeCancel() {
  window.speechSynthesis?.cancel();
  if (speechButton) speechButton.textContent = t('listen');
}
function showHelp(trigger) {
  openDialog(t('help').toUpperCase(), t('helpTitle'), trigger);
  const list = node('ol', 'help-steps');
  for (const [title, detail] of t('steps')) { const item = node('li'); item.append(node('strong', '', title), node('p', '', detail)); list.append(item); }
  elements.dialogBody.append(list);
  if (isNativeApp()) {
    const marker = new Image(); marker.src = './assets/hiro.png'; marker.alt = t('markerAlt'); marker.className = 'help-marker';
    elements.dialogBody.append(marker);
  } else {
    const link = node('a', 'button secondary', t('openCard'));
    link.href = './carta.html';
    elements.dialogBody.append(link);
  }
  elements.dialogBody.append(node('p', 'fine-print', t('markerHelp')));
}
function showAbout(trigger) {
  openDialog(t('about').toUpperCase(), 'Cantinho do Pedro', trigger);
  elements.dialogBody.append(node('p', '', t('aboutText')));
  elements.dialogBody.append(node('p', '', t('aboutTech')));
  const link = node('a', 'ingredients-link', t('credits'));
  link.href = './docs/MODELOS-E-CREDITOS.md'; link.target = '_blank'; link.rel = 'noopener';
  if (!isNativeApp()) elements.dialogBody.append(link);
}

function updateMarker(found) {
  if (mode !== 'ar') return;
  $('#ar-photo').disabled = !found;
  $('#tracking-status').textContent = found ? t('found') : t('searching');
  $('#tracking-status').classList.toggle('found', found);
  $('#marker-guide').hidden = found;
}
function stopCamera() {
  arViewer?.stopCamera();
}
function exitAR({ focus = true } = {}) {
  clearTimeout(cameraTimer);
  mode = 'preview'; startingAR = false;
  arViewer?.destroy(); arViewer = undefined;
  stopCamera();
  elements.overlay.hidden = true;
  elements.shell.inert = false;
  elements.shell.removeAttribute('aria-hidden');
  document.body.classList.remove('in-ar');
  if (!previewViewer && selected) createPreview();
  if (focus) $('#enter-ar').focus();
}
function arError(text) {
  exitAR({ focus: false });
  openDialog(t('cameraUnavailable'), t('cameraTitle'), $('#enter-ar'));
  elements.dialogBody.append(node('p', 'dialog-description', text));
  elements.dialogBody.append(node('p', '', t('previewError')));
  const button = node('button', 'button primary', t('continue'));
  button.addEventListener('click', closeDialog); elements.dialogBody.append(button);
  setTimeout(() => document.getElementById('error-popup')?.remove(), 1200);
}
async function enterAR() {
  if (mode === 'ar' || startingAR) return;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    arError(isNativeApp() ? t('cameraNative') : t('cameraHttps'));
    return;
  }
  startingAR = true;
  $('#enter-ar').disabled = true;
  try {
    await Promise.resolve();
    previewViewer?.destroy(); previewViewer = undefined;
    mode = 'ar';
    elements.overlay.hidden = false;
    elements.shell.inert = true;
    elements.shell.setAttribute('aria-hidden', 'true');
    document.body.classList.add('in-ar');
    $('#tracking-status').textContent = t('connecting');
    $('#tracking-status').classList.remove('found');
    $('#marker-guide').hidden = false;
    $('#ar-photo').disabled = true;
    arViewer = new ARViewer($('#ar-viewport'), {
      onMarker: updateMarker,
      onPhoto: blob => {
        if (!(blob instanceof Blob)) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a'); link.href = url; link.download = `${selected.id}-AR.png`;
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        $('#ar-photo-status').textContent = t('photoReady');
      },
      onPhotoError: () => { $('#ar-photo-status').textContent = t('photoError'); alert(t('photoError')); },
      onCameraReady: () => { clearTimeout(cameraTimer); updateMarker(false); },
      onCameraError: () => arError(t('cameraDenied')),
      onLoading: () => message($('#ar-model-message'), t('loadingModel'), { loading: true }),
      onReady: () => message($('#ar-model-message'), ''),
      onError: () => message($('#ar-model-message'), t('modelError'), { retry: () => arViewer?.show(selected) }),
    });
    arViewer.show(selected);
    $('#exit-ar').focus();
    cameraTimer = setTimeout(() => {
      if (mode === 'ar' && !arViewer?.cameraReady) arError(t('cameraTimeout'));
    }, 25000);
  } catch (error) { arError(error.message); }
  finally { startingAR = false; $('#enter-ar').disabled = false; }
}
window.addEventListener('pagehide', () => { stopCamera(); speechSynthesisSafeCancel(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'ar') exitAR({ focus: false });
  if (document.hidden) speechSynthesisSafeCancel();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape' && mode === 'ar' && !elements.dialog.open) exitAR(); });
document.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action || !menu) return;
  if (action === 'previous' || action === 'next') { select(adjacentItem(menu, selected.id, action === 'next' ? 1 : -1)); return; }
  const viewer = mode === 'ar' ? arViewer : previewViewer;
  if (action === 'rotate-left') viewer?.rotate(-1);
  if (action === 'rotate-right') viewer?.rotate(1);
  if (action === 'zoom-out') viewer?.changeZoom(-1);
  if (action === 'zoom-in') viewer?.changeZoom(1);
  if (action === 'reset') viewer?.reset();
});
$('#help-button').addEventListener('click', event => showHelp(event.currentTarget));
$('#about-button').addEventListener('click', event => showAbout(event.currentTarget));
$('#ingredients-button').addEventListener('click', event => showIngredients(event.currentTarget));
$('#ar-ingredients').addEventListener('click', event => showIngredients(event.currentTarget));
$('#close-dialog').addEventListener('click', closeDialog);
elements.dialog.addEventListener('close', () => { speechSynthesisSafeCancel(); dialogTrigger?.focus(); });
elements.dialog.addEventListener('click', event => { if (event.target === elements.dialog) { const rect = elements.dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(); } });
$('#enter-ar').addEventListener('click', enterAR);
$('#ar-photo').addEventListener('click', () => arViewer?.capture());
$('#exit-ar').addEventListener('click', () => exitAR());
$('#reload').addEventListener('click', () => location.reload());

try {
  if (!window.AFRAME) throw new Error('A biblioteca 3D não carregou.');
  const response = await fetch(new URL('../data/menu.json', import.meta.url));
  if (!response.ok) throw new Error('Ementa indisponível.');
  sourceMenu = validateMenu(await response.json());
  menu = localizeMenu(sourceMenu);
  selected = initialItem(menu, location.search);
  for (const category of menu.categories) {
    const button = node('button', 'category-button', category.name);
    button.dataset.category = category.id;
    button.addEventListener('click', () => select(itemsInCategory(menu, category.id)[0]));
    elements.categories.append(button);
  }
  $('#product-layout').hidden = false;
  render(); createPreview();
  if (isNativeApp()) {
    const carta = document.querySelector('.carta-link');
    carta?.addEventListener('click', event => { event.preventDefault(); showHelp(carta); });
    connectAndroidLifecycle({
      onBack: () => {
        if (elements.dialog.open) { closeDialog(); return true; }
        if (mode === 'ar') { exitAR(); return true; }
        return false;
      },
      onBackground: () => { if (mode === 'ar') exitAR({ focus: false }); speechSynthesisSafeCancel(); },
      onOpenMenu: id => { if (mode === 'ar') exitAR({ focus: false }); if (elements.dialog.open) closeDialog(); select(menu.items.find(item => item.id === id) ?? menu.items[0]); },
    }).catch(error => console.error('Não foi possível ligar o ciclo de vida Android.', error));
  }
} catch (error) { console.error(error); $('#fatal-error').hidden = false; }
