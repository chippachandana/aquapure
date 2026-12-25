const models = [
  { name: 'Classic', price: 6999 },
  { name: 'Plus', price: 7999 },
  { name: 'Prime', price: 8999 },
  { name: 'Advanced', price: 9999 },
  { name: 'Elite', price: 11999 },
  { name: 'Premium', price: 12999 },
  { name: 'Smart', price: 13999 },
  { name: 'Pro', price: 14999 },
  { name: 'Max', price: 16999 },
  { name: 'Ultra', price: 18999 },
];

const categories = [
  { name: 'RO', extra: 2000, capacity: 10 },
  { name: 'UV', extra: 0, capacity: 7 },
  { name: 'UF', extra: -1000, capacity: 8 },
  { name: 'RO + UV', extra: 3500, capacity: 12 },
  { name: 'RO + UV + UF', extra: 5000, capacity: 15 },
  { name: 'Alkaline', extra: 6000, capacity: 10 },
];

export const products = categories.flatMap(
  (category, categoryIndex) =>
    models.map((model, modelIndex) => {
      const number = categoryIndex * 10 + modelIndex + 1;
      const price = model.price + category.extra;

      return {
        id: `WP${String(number).padStart(3, '0')}`,
        name: `AquaPure ${model.name} ${category.name}`,
        category: category.name,
        price: price,
        wholesalePrice: Math.round(price * 0.8),
        capacity: `${category.capacity} Litres`,
        stock: 20 + modelIndex * 5,
        warranty: '1 Year',
        minimumBulkQuantity: 5,
        description:
          `AquaPure ${model.name} features ` +
          `${category.name} purification technology ` +
          `with ${category.capacity} litres of storage.`,
        image: null,
      };
    })
);

export default products;