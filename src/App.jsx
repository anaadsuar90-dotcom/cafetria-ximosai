import { useMemo, useState } from 'react';
import { ChevronLeft, Copy, ImageDown, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';

const WHATSAPP_NUMBER = '34660853782';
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
  const [notice, setNotice] = useState('');
  const count = Object.values(cart).reduce((sum, value) => sum + value, 0);
  const total = useMemo(() => products.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0), [cart]);
  const selected = products.filter(product => cart[product.id]);

  const change = (id, delta) => setCart(current => {
    const next = Math.max(0, (current[id] || 0) + delta);
    const updated = { ...current, [id]: next };
    if (!next) delete updated[id];
    return updated;
  });

  const orderText = () => [
    '☕ *NUEVO PEDIDO - URBAN BREW*',
    '',
    ...selected.map(product => `• ${cart[product.id]} × ${product.name} — ${money.format(product.price * cart[product.id])}`),
    '',
    `*TOTAL: ${money.format(total)}*`,
    '',
    'Pedido enviado desde la carta digital.'
  ].join('\n');

  const sendWhatsApp = () => {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderText())}`, '_blank', 'noopener,noreferrer');
  };

  const copyOrder = async () => {
    await navigator.clipboard.writeText(orderText());
    setNotice('Pedido copiado. Ya puedes pegarlo donde quieras.');
    setTimeout(() => setNotice(''), 2600);
  };

  const makeOrderImage = async () => {
    const width = 1080;
    const height = Math.max(900, 430 + selected.length * 110);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#173126');
    gradient.addColorStop(1, '#070b09');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#62e76f';
    ctx.font = '700 34px sans-serif';
    ctx.fillText('URBAN BREW', 80, 90);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px sans-serif';
    ctx.fillText('Nuevo pedido', 80, 175);
    ctx.fillStyle = '#aab6af';
    ctx.font = '30px sans-serif';
    ctx.fillText(new Date().toLocaleString('es-ES'), 80, 225);
    let y = 330;
    selected.forEach(product => {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px sans-serif';
      ctx.fillText(`${cart[product.id]} × ${product.name}`, 80, y);
      ctx.fillStyle = '#62e76f';
      ctx.textAlign = 'right';
      ctx.fillText(money.format(product.price * cart[product.id]), 1000, y);
      ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(255,255,255,.12)';
      ctx.beginPath();
      ctx.moveTo(80, y + 35);
      ctx.lineTo(1000, y + 35);
      ctx.stroke();
      y += 110;
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 38px sans-serif';
    ctx.fillText('TOTAL', 80, y + 50);
    ctx.fillStyle = '#62e76f';
    ctx.textAlign = 'right';
    ctx.font = '800 54px sans-serif';
    ctx.fillText(money.format(total), 1000, y + 50);
    ctx.textAlign = 'left';

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], 'pedido-urban-brew.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: 'Pedido Urban Brew', text: 'Pedido para Urban Brew', files: [file] });
    } else {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'pedido-urban-brew.png';
      link.click();
      URL.revokeObjectURL(link.href);
      setNotice('Imagen descargada. Ábrela y compártela por WhatsApp.');
      setTimeout(() => setNotice(''), 3000);
    }
  };

  if (checkout) return (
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
        <div className="actions">
          <button className="primary whatsapp" disabled={!count} onClick={sendWhatsApp}><MessageCircle size={20} /> Enviar por WhatsApp</button>
          <button className="secondary" disabled={!count} onClick={makeOrderImage}><ImageDown size={20} /> Compartir como imagen</button>
          <button className="secondary" disabled={!count} onClick={copyOrder}><Copy size={20} /> Copiar pedido</button>
        </div>
        {notice && <p className="notice">{notice}</p>}
        <p className="privacy">El pedido se abre en WhatsApp Business dirigido al 660 853 782. No hace falta API.</p>
      </section>
    </main>
  );

  return (
    <main className="shell">
      <header className="hero">
        <div className="brand"><span className="dot" /> Urban Brew</div>
        <div className="hero-copy"><span className="eyebrow">Carta digital</span><h1>Desayuno & Snacks</h1><p>Recién preparados para tu energía diaria.</p></div>
      </header>
      <section className="grid">
        {products.map(product => {
          const quantity = cart[product.id] || 0;
          return <article className="product" key={product.id}>
            <div className="image-wrap"><img src={product.image} alt={product.name} loading="lazy" /><span>Disponible</span></div>
            <div className="product-body"><h2>{product.name}</h2><p>{product.description}</p><div className="product-footer"><strong>{money.format(product.price)}</strong><div className="stepper"><button onClick={() => change(product.id, -1)} disabled={!quantity}><Minus size={16} /></button><span>{quantity}</span><button className="add" onClick={() => change(product.id, 1)}><Plus size={18} /></button></div></div></div>
          </article>;
        })}
      </section>
      <footer className="cartbar"><div><span>Tu pedido</span><strong>{money.format(total)}</strong></div><button onClick={() => setCheckout(true)} disabled={!count}>Ver pedido <span>{count}</span></button></footer>
    </main>
  );
}
