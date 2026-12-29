import { validateMenu, euro } from './catalog.js';
import { menuUrlForQr } from './urls.js';
import { initLanguage, t } from './i18n.js';
import { localizeMenu } from './menu-translations.js';

const $ = selector => document.querySelector(selector);
initLanguage();
let sourceMenu;

function qr() {
  const url = $('#menu-url').value.trim() === 'mesaesabor://menu' ? 'mesaesabor://menu' : menuUrlForQr($('#menu-url').value);
  $('#qr-code').replaceChildren();
  $('#printed-url').textContent = '';
  if (!url) {
    $('#qr-status').textContent = t('qrMissing');
    $('#qr-code').textContent = t('qrAvailable');
    return;
  }
  const code = window.qrcode(0, 'M');
  code.addData(url); code.make();
  $('#qr-code').innerHTML = code.createSvgTag({ cellSize: 3, margin: 4, scalable: true });
  $('#printed-url').textContent = url;
  $('#qr-status').textContent = url.startsWith('mesaesabor:') ? t('qrApp') : t('qrUpdated');
}

$('#menu-url').addEventListener('input', qr);

function renderMenu() {
  if (!sourceMenu) return;
  const menu = localizeMenu(sourceMenu);
  $('#printed-menu').replaceChildren();
  $('#print-steps').replaceChildren(...t('printSteps').map(text => {
    const li = document.createElement('li'); li.textContent = text; return li;
  }));
  for (const category of menu.categories) {
    const section = document.createElement('section');
    const title = document.createElement('h2'); title.textContent = category.name; section.append(title);
    for (const item of menu.items.filter(item => item.categoryId === category.id)) {
      const row = document.createElement('div'); row.className = 'menu-row';
      const name = document.createElement('span'); name.textContent = item.name;
      const price = document.createElement('strong'); price.textContent = euro(item.price);
      row.append(name, price); section.append(row);
    }
    $('#printed-menu').append(section);
  }
  qr();
}

window.addEventListener('menulanguagechange', renderMenu);
try {
  const response = await fetch(new URL('../data/menu.json', import.meta.url));
  if (!response.ok) throw new Error('Menu unavailable.');
  sourceMenu = validateMenu(await response.json());
  renderMenu();
} catch { $('#qr-status').textContent = t('printError'); }
