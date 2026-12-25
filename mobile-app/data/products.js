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

const purifiers = categories.flatMap(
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

// Dispensers, pumps, filters and spares: [name, price, specification, warranty, description]
const accessories = {
  Dispenser: [
    ['AquaPure Hot and Cold Floor Dispenser', 8499, '20 Litre bottle', '1 Year', 'Floor-standing white water dispenser with separate hot, normal and cold taps and a bottle on top.'],
    ['AquaPure Tabletop Water Dispenser', 4999, '20 Litre bottle', '1 Year', 'Compact tabletop water dispenser with two taps and a drip tray.'],
    ['AquaPure Bottom Loading Dispenser', 12999, '20 Litre bottle', '1 Year', 'Tall black and silver floor dispenser with a closed lower cabinet that hides the water bottle.'],
    ['AquaPure Stainless Steel Water Cooler', 18999, '40 Litres', '1 Year', 'Stainless steel commercial water cooler with two push taps for offices and schools.'],
    ['AquaPure Ceramic Water Dispenser', 1999, '10 Litres', '6 Months', 'White ceramic water dispenser pot with a small tap on a wooden stand.'],
  ],
  Pump: [
    ['AquaPure RO Booster Pump 100 GPD', 1899, '100 GPD, 24V DC', '6 Months', 'Compact diaphragm booster pump with a black motor body and white pump head for RO purifiers.'],
    ['AquaPure RO Booster Pump 300 GPD', 3499, '300 GPD, 36V DC', '6 Months', 'Heavy-duty diaphragm booster pump with a metal mounting bracket for large RO systems.'],
    ['AquaPure Automatic Bottle Pump', 699, 'USB rechargeable', '6 Months', 'Small rechargeable water bottle pump with a curved steel spout and one button on top.'],
    ['AquaPure Manual Bottle Pump', 299, 'Fits 20 Litre jars', '3 Months', 'Hand-press water pump with a blue push top and white spout for 20 litre jars.'],
    ['AquaPure Pressure Booster Pump', 5499, '0.5 HP', '1 Year', 'Electric domestic water pressure booster pump with a metal body and pipe connections.'],
  ],
  Filter: [
    ['AquaPure Sediment Filter Cartridge', 249, '10 inch, 5 micron', 'Not applicable', 'White cylindrical spun polypropylene sediment filter cartridge, 10 inches long.'],
    ['AquaPure Activated Carbon Filter', 399, '10 inch', 'Not applicable', 'Cylindrical activated carbon block filter cartridge with white end caps.'],
    ['AquaPure RO Membrane 80 GPD', 1499, '80 GPD', '6 Months', 'Slim white cylindrical reverse osmosis membrane element with black seals.'],
    ['AquaPure UF Membrane Filter', 899, '0.01 micron', '6 Months', 'Transparent cylindrical ultrafiltration membrane housing with white hollow fibres inside.'],
    ['AquaPure Alkaline Mineral Cartridge', 799, '10 inch', 'Not applicable', 'Transparent inline mineral filter cartridge filled with coloured mineral balls.'],
  ],
  'Spare Part': [
    ['AquaPure UV Lamp 11W', 449, '11 Watt', '3 Months', 'Slim clear glass ultraviolet lamp tube with white connector ends for water purifiers.'],
    ['AquaPure RO Power Adapter 24V', 549, '24V, 2.5A', '6 Months', 'Black power adapter brick with a cable and connector for RO water purifiers.'],
    ['AquaPure Purifier Tap', 199, 'Standard fit', '3 Months', 'Blue and white plastic replacement tap for a water purifier tank.'],
    ['AquaPure Solenoid Valve 24V', 349, '24V DC', '3 Months', 'Small white plastic solenoid valve with a coil and two pipe connectors.'],
    ['AquaPure Filter Housing Kit', 649, '10 inch', '6 Months', 'Transparent and blue pre-filter housing bowl with a wrench and connectors.'],
  ],
};

const extras = Object.entries(accessories)
  .flatMap(([category, items]) => items.map((item) => [category, ...item]))
  .map(([category, name, price, capacity, warranty, description], index) => ({
    id: `WP${String(61 + index).padStart(3, '0')}`,
    name,
    category,
    price,
    wholesalePrice: Math.round(price * 0.8),
    capacity,
    stock: 40,
    warranty,
    minimumBulkQuantity: 5,
    description,
    image: null,
  }));

export const products = [...purifiers, ...extras];

export default products;