import { getLanguage } from './i18n.js';

const categories = { principais: 'Main dishes', bebidas: 'Drinks', sobremesas: 'Desserts' };
const products = {
  'pizza-margherita': ['Margherita Pizza', 'Pizza with tomato sauce, mozzarella and basil.'],
  hamburguer: ['Classic Cheeseburger', 'Beef burger with cheese, lettuce and tomato in a toasted bun.'],
  esparguete: ['Spaghetti with Meatballs', 'Spaghetti with beef meatballs, tomato sauce and basil.'],
  entrecosto: ['Barbecue Ribs', 'Roasted pork ribs coated in barbecue sauce.'],
  'sumo-laranja': ['Orange Juice', 'Orange juice served in a glass.'],
  agua: ['Still Water', 'Still water served in a bottle.'],
  'chocolate-quente': ['House Hot Chocolate', 'Hot chocolate with whipped cream and marshmallows.'],
  'bolo-chocolate': ['Layered Chocolate Cake', 'A slice of chocolate cake with cream filling and chocolate topping.'],
  cheesecake: ['Berry Cheesecake', 'A slice of cheesecake with a biscuit base and berry topping.'],
  'taca-gelado': ['Vanilla Ice Cream Sundae', 'Vanilla ice cream with chocolate sauce, whipped cream, sprinkles and a cherry.']
};
const ingredients = {
  'massa de pizza de trigo': 'Wheat pizza dough', tomate: 'Tomato', mozzarella: 'Mozzarella', manjericão: 'Basil', azeite: 'Olive oil', sal: 'Salt',
  'pão de hambúrguer': 'Burger bun', 'carne de vaca': 'Beef', 'queijo cheddar': 'Cheddar cheese', alface: 'Lettuce', pimenta: 'Pepper',
  'esparguete de trigo': 'Wheat spaghetti', 'pão ralado': 'Breadcrumbs', ovo: 'Egg', cebola: 'Onion', alho: 'Garlic',
  'entrecosto de porco': 'Pork ribs', vinagre: 'Vinegar', 'açúcar mascavado': 'Brown sugar', 'paprica fumada': 'Smoked paprika',
  laranja: 'Orange', 'água mineral natural': 'Natural mineral water', leite: 'Milk', chocolate: 'Chocolate', cacau: 'Cocoa', 'açúcar': 'Sugar', natas: 'Cream', marshmallows: 'Marshmallows',
  'farinha de trigo': 'Wheat flour', ovos: 'Eggs', manteiga: 'Butter', fermento: 'Baking powder', 'queijo creme': 'Cream cheese',
  'bolacha de trigo': 'Wheat biscuit', 'frutos vermelhos': 'Berries', baunilha: 'Vanilla', confeitos: 'Sprinkles', cereja: 'Cherry'
};
const pointNotes = {
  'pizza-margherita': ["The sauce base, spread over the dough.", "Cheese melted in pieces.", "Leaves that add aroma to the pizza.", "The base and crust of the pizza."],
  'hamburguer': ["Holds the filling, above and below.", "Melted over the beef.", "The main part of the burger.", "Slices that add freshness.", "A crisp layer under the tomato."],
  'esparguete': ["Used in the meatballs.", "Leaves placed on top.", "The sauce base.", "The pasta at the base of the dish."],
  'entrecosto': ["Roasted meat on the bone.", "The base of the barbecue sauce covering the meat."],
  'sumo-laranja': ["The only ingredient in the juice."],
  'agua': ["Still water, served in the bottle."],
  'chocolate-quente': ["Whipped and placed on top.", "Scattered over the cream."],
  'bolo-chocolate': ["The topping of the cake.", "The light filling between the layers.", "Gives the sponge its colour and flavour."],
  'cheesecake': ["The topping of the slice.", "The base of the creamy filling.", "The bottom layer of the slice."],
  'taca-gelado': ["The finishing touch on top.", "Whipped, under the cherry.", "Sauce running down the ice cream.", "Flavours the ice cream."]
};
export function localizeMenu(menu) {
  if (getLanguage() === 'pt') return menu;
  return { ...menu,
    categories: menu.categories.map(category => ({ ...category, name: categories[category.id] ?? category.name })),
    items: menu.items.map(item => ({ ...item, name: products[item.id]?.[0] ?? item.name,
      description: products[item.id]?.[1] ?? item.description,
      ingredients: item.ingredients.map(value => ingredients[value] ?? value),
      points: (item.points ?? []).map((point, index) => ({ ...point,
        ingredient: ingredients[point.ingredient] ?? point.ingredient,
        note: pointNotes[item.id]?.[index] ?? point.note })) }))
  };
}
