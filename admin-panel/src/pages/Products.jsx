import { useState } from 'react';
import { Empty, Page, Search, Select } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { matches, rupees } from '../format.js';

const FIELDS = ['price', 'wholesalePrice', 'stock'];

function ProductRow({ product }) {
  const { act } = useData();
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const values = Object.fromEntries(FIELDS.map((field) => [field, Number(draft[field])]));
    if (await act('updateInventory', { productId: product.id, ...values }, `${product.name} updated`)) setDraft(null);
    setBusy(false);
  };
  return (
    <tr>
      <td>{product.image ? <img src={product.image} alt="" className="thumb" loading="lazy" /> : <span className="badge warn">No image</span>}</td>
      <td>{product.name}<br /><span className="muted">{product.id} | {product.category}</span></td>
      {FIELDS.map((field) => (
        <td key={field} className="num">
          {draft ? <input type="number" min="0" step="1" value={draft[field]} aria-label={`${field} for ${product.name}`} onChange={(event) => setDraft({ ...draft, [field]: event.target.value })} />
            : field === 'stock' ? <span className={product.stock <= 5 ? 'low' : ''}>{product.stock}</span> : rupees(product[field])}
        </td>
      ))}
      <td>
        {draft ? <div className="actions"><button type="button" disabled={busy} onClick={save}>Save</button><button type="button" className="secondary" disabled={busy} onClick={() => setDraft(null)}>Cancel</button></div>
          : <button type="button" className="secondary" onClick={() => setDraft(Object.fromEntries(FIELDS.map((field) => [field, product[field]])))}>Edit</button>}
      </td>
    </tr>
  );
}

export default function Products() {
  const { products, loaded, errors } = useData();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const categories = Object.fromEntries([...new Set(products.map((product) => product.category))].map((name) => [name, name]));
  const shown = products.filter((product) => (!category || product.category === category) && matches(search, product.id, product.name));
  const missing = products.filter((product) => !product.image).length;
  return (
    <Page title={`Products (${shown.length})`} source={{ loaded: loaded.products, error: errors.products }}>
      {missing ? <p className="alert">{missing} products still have no image.</p> : null}
      <div className="filters">
        <Search value={search} onChange={setSearch} placeholder="Search product name or ID" />
        <Select label="Category" value={category} onChange={setCategory} options={categories} />
      </div>
      {shown.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Image</th><th>Product</th><th className="num">Retail</th><th className="num">Wholesale</th><th className="num">Stock</th><th>Action</th></tr></thead>
          <tbody>{shown.map((product) => <ProductRow key={product.id} product={product} />)}</tbody>
        </table></div>
      ) : <Empty>No products to show.</Empty>}
    </Page>
  );
}
