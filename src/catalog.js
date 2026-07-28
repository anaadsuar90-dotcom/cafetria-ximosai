export const FOOD_IDS = [
  'bocadillo_tortilla',
  'coca_tomate',
  'croissants',
  'tostadas'
];

export const PRODUCT_IDS = [...FOOD_IDS, 'cafe', 'manzanilla'];

export const INITIAL_PRODUCTS = [
  {
    id: 'bocadillo_tortilla',
    name: 'Bocadillo de tortilla de patata',
    description: 'Huevo campero, patata agria y cebolla caramelizada.',
    category: 'food',
    price: 6.5,
    imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: true,
    stock: 20,
    initialStock: 20
  },
  {
    id: 'coca_tomate',
    name: 'Coca de tomate',
    description: 'Receta tradicional con tomate natural y AOVE.',
    category: 'food',
    price: 4.2,
    imageUrl: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: true,
    stock: 20,
    initialStock: 20
  },
  {
    id: 'croissants',
    name: 'Croissants',
    description: 'Mantequilla pura, horneados cada mañana.',
    category: 'food',
    price: 2.5,
    imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: true,
    stock: 20,
    initialStock: 20
  },
  {
    id: 'tostadas',
    name: 'Tostadas',
    description: 'Pan de masa madre con tomate fresco y aceite de oliva virgen extra.',
    category: 'food',
    price: 3,
    imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: true,
    stock: 20,
    initialStock: 20
  },
  {
    id: 'cafe',
    name: 'Café',
    description: 'Mezcla de especialidad con tueste medio.',
    category: 'drink',
    price: 1.8,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: false,
    stock: null,
    initialStock: null
  },
  {
    id: 'manzanilla',
    name: 'Manzanilla',
    description: 'Infusión suave de manzanilla ecológica con toque de miel.',
    category: 'drink',
    price: 1.6,
    imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1200&q=85',
    active: true,
    trackStock: false,
    stock: null,
    initialStock: null
  }
];

export const INITIAL_TABLES = [
  { id: 'T1', label: 'Terraza 1', zone: 'terrace', status: 'free', active: true },
  { id: 'T2', label: 'Terraza 2', zone: 'terrace', status: 'free', active: true },
  { id: 'I1', label: 'Interior 1', zone: 'indoor', status: 'free', active: true },
  { id: 'I2', label: 'Interior 2', zone: 'indoor', status: 'free', active: true }
];
