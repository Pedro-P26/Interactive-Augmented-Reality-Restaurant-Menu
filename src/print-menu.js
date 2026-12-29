import { validateMenu, euro } from './catalog.js';
import { menuUrlForQr } from './urls.js';
const $ = selector => document.querySelector(selector);
function qr() {
  const url = $('#menu-url').value.trim() === 'mesaesabor://menu' ? 'mesaesabor://menu' : menuUrlForQr($('#menu-url').value);
  $('#qr-code').replaceChildren();
  $('#printed-url').textContent = '';
  if (!url) {
    $('#qr-status').textContent = 'Introduz o endereço HTTPS onde publicaste a aplicação.';
    $('#qr-code').textContent = 'QR disponível após definir o endereço da aplicação.';
    return;
  }
  const code = window.qrcode(0, 'M');
  code.addData(url); code.make();
  $('#qr-code').innerHTML = code.createSvgTag({ cellSize: 3, margin: 4, scalable: true });
  $('#printed-url').textContent = url;
  $('#qr-status').textContent = url.startsWith('mesaesabor:') ? 'Este QR abre a app Android instalada. Instala o APK primeiro.' : 'QR atualizado. Confirma o endereço antes de imprimir.';
}
$('#menu-url').addEventListener('input', qr);
try {
  const response = await fetch(new URL('../data/menu.json', import.meta.url));
  if (!response.ok) throw new Error('Ementa indisponível.');
  const menu = validateMenu(await response.json());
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
} catch { $('#qr-status').textContent = 'Não foi possível carregar a carta.'; }
