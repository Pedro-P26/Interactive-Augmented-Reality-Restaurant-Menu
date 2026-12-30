import { getLanguage } from './i18n.js';
export const euro = value => new Intl.NumberFormat(getLanguage() === 'pt' ? 'pt-PT' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(value);
export function validateMenu(menu) {
  if (!menu?.restaurant?.name || !Array.isArray(menu.categories) || !Array.isArray(menu.items) || !menu.items.length) throw new Error('Ementa incompleta.');
  const categories = new Set(menu.categories.map(category => category.id));
  const ids = new Set();
  for (const item of menu.items) {
    if (!item.id || ids.has(item.id) || !categories.has(item.categoryId) || !item.name || !item.description || !Number.isFinite(item.price) || item.price < 0 || !Array.isArray(item.ingredients) || !item.ingredients.length || !item.model?.path || !/^assets\/modelos\/[a-z0-9-]+\.glb$/.test(item.model.path)) throw new Error('Produto inválido na ementa.');
    // The position is relative to the centre and size of the model.
    for (const point of item.points ?? []) {
      if (!item.ingredients.includes(point.ingredient) || !point.note || !Array.isArray(point.position) || point.position.length !== 3 || !point.position.every(value => Number.isFinite(value) && Math.abs(value) <= .6)) throw new Error('Ponto de ingrediente inválido na ementa.');
    }
    ids.add(item.id);
  }
  if (menu.categories.some(category => !menu.items.some(item => item.categoryId === category.id))) throw new Error('Categoria vazia.');
  return menu;
}
export function itemsInCategory(menu, categoryId) { return menu.items.filter(item => item.categoryId === categoryId); }
export function adjacentItem(menu, itemId, direction) {
  const index = menu.items.findIndex(item => item.id === itemId);
  if (index < 0 || ![-1, 1].includes(direction)) throw new Error('Navegação inválida.');
  return menu.items[(index + direction + menu.items.length) % menu.items.length];
}
export function categoryName(menu, categoryId) { return menu.categories.find(category => category.id === categoryId)?.name ?? ''; }
export function initialItem(menu, search = '') {
  const id = new URLSearchParams(search).get('prato');
  return menu.items.find(item => item.id === id) ?? menu.items[0];
}
