/**
 * Product categories. Keys are stable identifiers stored in the database;
 * display labels live in the i18n catalogs (categories.<key>).
 */
export const CATEGORY_KEYS = [
  'produce',
  'dairy',
  'bakery',
  'meat_fish',
  'frozen',
  'pantry',
  'beverages',
  'snacks',
  'hygiene',
  'household',
  'pharmacy',
  'baby',
  'pets',
  'other',
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const DEFAULT_CATEGORY: CategoryKey = 'other';

/**
 * Keyword hints (accent-stripped, lowercase) used to auto-suggest a category
 * for items parsed from receipts. French first — Quebec receipts are
 * predominantly French — plus common English, German, Spanish, Italian and
 * Dutch staples for North-American and European receipts.
 */
const CATEGORY_HINTS: Record<CategoryKey, string[]> = {
  produce: [
    'pomme', 'banane', 'orange', 'raisin', 'fraise', 'bleuet', 'laitue',
    'tomate', 'carotte', 'oignon', 'patate', 'pomme de terre', 'brocoli',
    'concombre', 'poivron', 'avocat', 'citron', 'lime', 'apple', 'banana',
    'lettuce', 'tomato', 'onion', 'potato', 'legume', 'fruit',
   'apfel', 'kartoffel', 'zwiebel', 'gurke', 'manzana', 'platano', 'cebolla', 'patata', 'mela', 'banana', 'pomodoro', 'cipolla', 'appel', 'ui', 'aardappel', 'obst', 'gemuse', 'verdura', 'fruta',],
  dairy: [
    'lait', 'fromage', 'yogourt', 'yogurt', 'beurre', 'creme', 'oeuf',
    'milk', 'cheese', 'butter', 'egg', 'margarine',
   'milch', 'kase', 'joghurt', 'sahne', 'quark', 'ei', 'eier', 'leche', 'queso', 'huevo', 'mantequilla', 'latte', 'formaggio', 'uova', 'burro', 'melk', 'kaas', 'boter', 'yoghurt',],
  bakery: ['pain', 'baguette', 'bagel', 'muffin', 'croissant', 'tortilla', 'bread', 'brioche', 'brot', 'brotchen', 'pan', 'bolleria', 'pane', 'brood', 'toast',],
  meat_fish: [
    'poulet', 'boeuf', 'porc', 'jambon', 'saucisse', 'bacon', 'dinde',
    'saumon', 'crevette', 'thon', 'tilapia', 'chicken', 'beef', 'pork',
    'turkey', 'salmon', 'shrimp', 'viande', 'poisson', 'hache',
   'huhn', 'hahnchen', 'rind', 'schwein', 'wurst', 'schinken', 'lachs', 'pollo', 'cerdo', 'ternera', 'jamon', 'salmon fresco', 'manzo', 'maiale', 'prosciutto', 'kip', 'rund', 'varken', 'vis', 'fisch', 'hackfleisch', 'carne',],
  frozen: ['surgele', 'congele', 'frozen', 'creme glacee', 'pizza surgelee', 'tiefkuhl', 'tk ', 'congelado', 'surgelato', 'diepvries', 'eis ',],
  pantry: [
    'riz', 'pates', 'farine', 'sucre', 'sel', 'huile', 'cereale', 'conserve',
    'sauce', 'soupe', 'rice', 'pasta', 'flour', 'sugar', 'oil', 'cereal',
    'beurre arachide', 'confiture', 'ketchup', 'mayonnaise', 'moutarde',
   'reis', 'nudeln', 'mehl', 'zucker', 'salz', 'ol ', 'arroz', 'aceite', 'harina', 'azucar', 'olio', 'farina', 'zucchero', 'rijst', 'meel', 'suiker', 'dosen', 'konserve',],
  beverages: [
    'jus', 'eau', 'cafe', 'the', 'boisson', 'soda', 'cola', 'liqueur',
    'juice', 'water', 'coffee', 'tea', 'lait amande', 'lait soya',
   'saft', 'wasser', 'kaffee', 'tee', 'zumo', 'cafe molido', 'cerveza sin', 'succo', 'acqua', 'caffe', 'sap', 'koffie', 'thee', 'limonade', 'cola light',],
  snacks: ['croustille', 'chips', 'chocolat', 'bonbon', 'biscuit', 'craquelin', 'barre', 'noix', 'cookie', 'candy', 'schokolade', 'kekse', 'galletas', 'patatas fritas', 'cioccolato', 'biscotti', 'koekjes', 'chocolade', 'nusse', 'gummibar',],
  hygiene: [
    'shampooing', 'savon', 'dentifrice', 'deodorant', 'rasoir', 'papier hygienique',
    'shampoo', 'soap', 'toothpaste', 'mouchoir', 'serviette hygienique', 'couche adulte',
   'zahnpasta', 'duschgel', 'seife', 'champu', 'jabon', 'sapone', 'zeep', 'tandpasta', 'toilettenpapier', 'papel higienico',],
  household: [
    'detergent', 'savon vaisselle', 'javel', 'essuie-tout', 'sac poubelle',
    'nettoyant', 'lessive', 'bleach', 'paper towel', 'aluminium', 'pellicule',
   'spulmittel', 'waschmittel', 'mullbeutel', 'detergente', 'lejia', 'detersivo', 'afwasmiddel', 'wasmiddel', 'putzmittel',],
  pharmacy: ['tylenol', 'advil', 'ibuprofene', 'acetaminophene', 'vitamine', 'sirop', 'pansement', 'allergie', 'paracetamol', 'aspirin', 'ibuprofen', 'vitamin ', 'jarabe', 'sciroppo', 'hoestdrank',],
  baby: ['couche', 'bebe', 'formule', 'puree bebe', 'diaper', 'baby', 'lingette', 'windel', 'panal', 'pannolino', 'luier', 'babynahrung',],
  pets: ['chien', 'chat', 'litiere', 'nourriture animale', 'dog', 'cat', 'pet', 'hund', 'katze', 'perro', 'gato', 'cane', 'gatto', 'hond', 'kat ', 'tierfutter',],
  other: [],
};

import { normalizeText } from './matching';

/** Suggest a category from an item name. Falls back to 'other'. */
export function suggestCategory(name: string): CategoryKey {
  const norm = normalizeText(name);
  for (const key of CATEGORY_KEYS) {
    if (key === 'other') continue;
    for (const hint of CATEGORY_HINTS[key]) {
      if (norm.includes(hint)) return key;
    }
  }
  return DEFAULT_CATEGORY;
}
