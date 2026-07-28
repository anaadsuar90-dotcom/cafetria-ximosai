import { useMemo, useState } from 'react';
import { ChevronLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';

const products = [
  { id: 'bocadillo_tortilla', name: 'Bocadillo de tortilla de patata', description: 'Huevo campero, patata agria y cebolla caramelizada.', price: 6.5, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1200&q=85' },
  { id: 'coca_tomate', name: 'Coca de tomate', description: 'Receta tradicional con tomate natural y AOVE.', price: 4.2, image: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1200&q=85' },
  { id: 'croissants', name: 'Croissants', description: 'Mantequilla pura, horneados cada mañana.', price: 2.5, image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1200&q=85' },
  { id: 'tostadas', name: 'Tostadas', description: 'Pan de masa madre con tomate fresco y aceite de oliva virgen extra.', price: 3, image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=85' },
  { id: 'cafe', name: 'Café', description: 'Specialty blend, tueste medio.', price: 1.8, image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85' },
  { id: 'manzanilla', name: 'Manzanilla', description: 'Infusión suave de manzanilla ecológica con toque de miel.', price: 1.6, image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1200&q=85' }
];

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export default function App() {
  const [cart, setCart] = useState({});
  const [checkout, setCheckout] = useState(false);
  const count = Object.values(cart).reduce((sum, value) => sum + value, 0);
  const total = useMemo(() => products.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0), [cart]);

  const change = (id, delta) => {
    setCart(current => {
      const next = Math.max(0, (current[id] || 0) + delta);
      const updated = { ...current, [id]: next };
      if (!next) delete updated[id];
      return updated;
    });
  };

  if (checkout) {
    const selected = products.filter(product => cart[product.id]);
    return (
      <main className="shell">
        <header className="topbar">
          <button className="icon-button" onClick={() => setCheckout(false)} aria-label="Volver"><ChevronLeft /></button>
          <div><span className="eyebrow">Urban Brew</span><h1>Tu pedido</h1></div>
          <ShoppingBag />
        </header>
        <section className="checkout-card">
          {selected.length === 0 ? <p className="empty">Todavía no has añadido nada.</p> : selected.map(product => (
            <article className="checkout-row" key={product.id}>
              <img src={product.image} alt="" />
              <div className="checkout-copy"><strong>{product.name}</strong><span>{cart[product.id]} × {money.format(product.price)}</span></div>
              <strong>{money.format(product.price * cart[product.id])}</strong>
              <button className="trash" onClick={() => change(product.id, -cart[product.id])} aria-label={`Eliminar ${product.name}`}><Trash2 size={18} /></button>
            </article>
          ))}
          <div className="total"><span>Total</span><strong>{money.format(total)}</strong></div>
          <button className="primary" disabled={!count} onClick={() => alert('Pedido preparado. Próximamente se podrá enviar a la cafetería.')}>Confirmar pedido</button>
        </section>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="hero">
        <div className="brand"><span className="dot" /> Urban Brew</div>
        <div className="hero-copy"><span className="eyebrow">Carta digital</span><h1>Desayuno & Snacks</h1><p>Recién preparados para tu energía diaria.</p></div>
      </header>
      <section className="grid">
        {products.map(product => {
          const quantity = cart[product.id] || 0;
          return (
            <article className="product" key={product.id}>
              <div className="image-wrap"><img src={product.image} alt={product.name} loading="lazy" /><span>Disponible</span></div>
              <div className="product-body"><h2>{product.name}</h2><p>{product.description}</p><div className="product-footer"><strong>{money.format(product.price)}</strong><div className="stepper"><button onClick={() => change(product.id, -1)} disabled={!quantity} aria-label={`Quitar ${product.name}`}><Minus size={16} /></button><span>{quantity}</span><button className="add" onClick={() => change(product.id, 1)} aria-label={`Añadir ${product.name}`}><Plus size={18} /></button></div></div></div>
            </article>
          );
        })}
      </section>
      <footer className="cartbar">
        <div><span>Tu pedido</span><strong>{money.format(total)}</strong></div>
        <button onClick={() => setCheckout(true)} disabled={!count}>Ver pedido <span>{count}</span></button>
      </footer>
    </main>
  );
}
