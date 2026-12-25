// Pure cart rules shared by the customer (retail) and dealer (wholesale) views.
export const unitPrice = (product, isDealer) => (isDealer ? product.wholesalePrice : product.price);
export const minimumQuantity = (product, isDealer) => (isDealer ? product.minimumBulkQuantity || 1 : 1);
export const canBuy = (product, isDealer) => product.stock >= minimumQuantity(product, isDealer);

// Sets an exact quantity, kept between the minimum and the available stock. 0 removes it.
export function setQuantity(cart, product, quantity, isDealer) {
  const next = { ...cart };
  if (!Number.isFinite(quantity) || quantity <= 0 || !canBuy(product, isDealer)) {
    delete next[product.id];
    return next;
  }
  next[product.id] = Math.min(product.stock, Math.max(minimumQuantity(product, isDealer), Math.floor(quantity)));
  return next;
}

// The first tap adds the minimum quantity; going below the minimum removes the item.
export function changeQuantity(cart, product, change, isDealer) {
  const target = (cart[product.id] || 0) + change;
  if (change < 0 && target < minimumQuantity(product, isDealer)) return setQuantity(cart, product, 0, isDealer);
  return setQuantity(cart, product, target, isDealer);
}

export function summarizeCart(products, cart, isDealer) {
  const items = products
    .filter((product) => cart[product.id] > 0)
    .map((product) => {
      const quantity = cart[product.id];
      const price = unitPrice(product, isDealer);
      const minimum = minimumQuantity(product, isDealer);
      let problem = '';
      if (product.stock < minimum) problem = 'Out of stock. Please remove this item.';
      else if (quantity > product.stock) problem = `Only ${product.stock} left. Please reduce the quantity.`;
      else if (quantity < minimum) problem = `Minimum quantity is ${minimum}.`;
      return { ...product, quantity, unitPrice: price, lineTotal: price * quantity, problem };
    });
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    valid: items.length > 0 && items.every((item) => !item.problem),
  };
}
