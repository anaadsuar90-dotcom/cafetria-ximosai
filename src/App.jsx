import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  CircleHelp,
  Coffee,
  Copy,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
  UtensilsCrossed,
  WifiOff,
  X
} from 'lucide-react';
import { isFirebaseConfigured } from './firebase.js';
import {
  createReservation,
  subscribeReservationSlots,
  subscribeTables
} from './firebaseData.js';
import { INITIAL_TABLES } from './catalog.js';
import { recordOrder, subscribeProducts } from './sheetsData.js';
import {
  buildOrderDraft,
  buildOrderText,
  createOrderId,
  dateInputValue,
  isValidMobile,
  money,
  nextHalfHour,
  normalizePhone,
  whatsappUrl
} from './orderUtils.js';

const sourceLabel = source => source === 'waiter' ? 'Camarero' : 'Cliente';

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Algunos navegadores bloquean Clipboard API aunque el usuario haya pulsado.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('copy-not-supported');
}

function TablePicker({ tables, reservedTables, selected, onSelect, compact = false }) {
  const byZone = zone => tables.filter(table => table.zone === zone);
  const statusFor = table => {
    if (table.status === 'occupied') return 'occupied';
    if (table.status === 'reserved' || reservedTables.has(table.id)) return 'reserved';
    return 'free';
  };

  return (
    <div className={`table-map ${compact ? 'compact' : ''}`}>
      {[
        ['terrace', 'Terraza'],
        ['indoor', 'Interior']
      ].map(([zone, label]) => (
        <section className="zone" key={zone}>
          <h3>{label}</h3>
          <div className="tables">
            {byZone(zone).map(table => {
              const status = statusFor(table);
              return (
                <button
                  type="button"
                  className={`table ${status} ${selected === table.id ? 'selected' : ''}`}
                  key={table.id}
                  disabled={status !== 'free'}
                  onClick={() => onSelect(table.id)}
                  aria-label={`${table.label}: ${
                    status === 'free' ? 'libre' : status === 'reserved' ? 'reservada' : 'ocupada'
                  }`}
                >
                  <span>{table.id}</span>
                  <small>{table.label.replace(/^\w+\s/, '')}</small>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function HelpButton({ onClick }) {
  return (
    <button className="help-fab" type="button" onClick={onClick}>
      <CircleHelp aria-hidden="true" />
      <span>Cómo funciona</span>
    </button>
  );
}

function HelpModal({ onClose, onReserve }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <header className="modal-header">
          <div>
            <span className="eyebrow">Guía rápida</span>
            <h2 id="help-title">Cómo funciona</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Cerrar instrucciones">
            <X />
          </button>
        </header>

        <p className="help-intro">
          Usa esta web desde cualquier móvil, tableta u ordenador. No necesitas instalar nada:
          abre la carta, haz tu pedido o consulta las mesas disponibles en tiempo real.
        </p>

        <div className="help-grid">
          <section className="help-section" aria-labelledby="order-guide-title">
            <div className="help-section-title">
              <ShoppingBag aria-hidden="true" />
              <div>
                <span className="eyebrow">Pedir</span>
                <h3 id="order-guide-title">Haz un pedido</h3>
              </div>
            </div>
            <ol className="guide-steps">
              <li><span>1</span><div><strong>Elige el modo.</strong><p>Cliente para pedir o Camarero para atender una mesa.</p></div></li>
              <li><span>2</span><div><strong>Añade productos.</strong><p>Pulsa + en la carta y revisa las unidades disponibles.</p></div></li>
              <li><span>3</span><div><strong>Revisa “Tu pedido”.</strong><p>Escribe tu nombre, móvil y elige mesa o recogida.</p></div></li>
              <li><span>4</span><div><strong>Confirma.</strong><p>Se abrirá WhatsApp con el pedido listo para enviar.</p></div></li>
            </ol>
          </section>

          <section className="help-section reservation-guide" aria-labelledby="reservation-guide-title">
            <div className="help-section-title">
              <CalendarDays aria-hidden="true" />
              <div>
                <span className="eyebrow">Reservar</span>
                <h3 id="reservation-guide-title">Reserva una mesa</h3>
              </div>
            </div>
            <ol className="guide-steps">
              <li><span>1</span><div><strong>Abre la reserva.</strong><p>Pulsa el botón de abajo desde cualquier parte de la aplicación.</p></div></li>
              <li><span>2</span><div><strong>Elige fecha y hora.</strong><p>La disponibilidad se actualiza automáticamente.</p></div></li>
              <li><span>3</span><div><strong>Selecciona una mesa verde.</strong><p>Verde: libre · Amarillo: reservada · Rojo: ocupada.</p></div></li>
              <li><span>4</span><div><strong>Completa tus datos.</strong><p>Indica nombre, móvil y número de personas.</p></div></li>
              <li><span>5</span><div><strong>Confirma la reserva.</strong><p>Verás en pantalla la mesa, el día y la hora confirmados.</p></div></li>
            </ol>
            <button className="primary help-reserve" type="button" onClick={onReserve}>
              <CalendarDays /> Reservar una mesa ahora
            </button>
          </section>
        </div>

        <p className="help-note">
          <MapPin aria-hidden="true" /> Para reservar necesitas conexión a internet. Si una mesa deja
          de estar libre mientras completas los datos, el plano se actualizará para que elijas otra.
        </p>
      </section>
    </div>
  );
}

function ReservationModal({ tables, onClose, notify }) {
  const defaultSlot = useMemo(() => nextHalfHour(), []);
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    date: defaultSlot.date,
    time: defaultSlot.time,
    people: 2,
    tableId: ''
  });
  const [reservedTables, setReservedTables] = useState(new Set());
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoadingSlots(true);
    setForm(current => ({ ...current, tableId: '' }));
    const unsubscribe = subscribeReservationSlots(
      form.date,
      form.time,
      slots => {
        setReservedTables(slots);
        setLoadingSlots(false);
      },
      () => {
        setError('No se pudo consultar la disponibilidad. Comprueba tu conexión.');
        setLoadingSlots(false);
      }
    );
    return unsubscribe;
  }, [form.date, form.time]);

  const update = event => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setError('');
  };

  const submit = async event => {
    event.preventDefault();
    if (form.customerName.trim().length < 2) {
      setError('Escribe un nombre válido.');
      return;
    }
    if (!isValidMobile(form.customerPhone)) {
      setError('Escribe un móvil español válido de 9 cifras.');
      return;
    }
    if (form.date < dateInputValue(new Date())) {
      setError('La fecha no puede estar en el pasado.');
      return;
    }
    if (!/^\d{2}:(00|30)$/.test(form.time)) {
      setError('Selecciona una hora en intervalos de 30 minutos.');
      return;
    }
    if (!Number.isInteger(Number(form.people)) || Number(form.people) < 1 || Number(form.people) > 12) {
      setError('Selecciona entre 1 y 12 personas.');
      return;
    }
    if (!form.tableId) {
      setError('Selecciona una mesa libre.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const reservation = await createReservation({
        ...form,
        customerPhone: normalizePhone(form.customerPhone)
      });
      setConfirmation(reservation);
      notify(`Mesa ${reservation.tableId} reservada correctamente.`);
    } catch (reservationError) {
      setError(
        reservationError.code === 'slot-taken'
          ? 'Otra persona acaba de reservar esa mesa. El plano ya está actualizado.'
          : reservationError.message || 'No se pudo completar la reserva.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="reservation-title">
        <header className="modal-header">
          <div>
            <span className="eyebrow">Miniplano en tiempo real</span>
            <h2 id="reservation-title">Reservar mesa</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar reserva">
            <X />
          </button>
        </header>

        {confirmation ? (
          <div className="success-panel">
            <CheckCircle2 size={52} />
            <h3>Reserva confirmada</h3>
            <p>
              {confirmation.tableId} · {confirmation.date} a las {confirmation.time} ·{' '}
              {confirmation.people} {Number(confirmation.people) === 1 ? 'persona' : 'personas'}
            </p>
            <button className="primary" onClick={onClose}>Volver a la carta</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <ol className="reservation-progress" aria-label="Pasos para reservar">
              <li><span>1</span> Fecha y hora</li>
              <li><span>2</span> Mesa verde</li>
              <li><span>3</span> Datos y confirmar</li>
            </ol>

            <div className="slot-controls">
              <label>
                Fecha
                <input
                  name="date"
                  type="date"
                  min={dateInputValue(new Date())}
                  value={form.date}
                  onChange={update}
                  required
                />
              </label>
              <label>
                Hora
                <input
                  name="time"
                  type="time"
                  step="1800"
                  value={form.time}
                  onChange={update}
                  required
                />
              </label>
            </div>

            {loadingSlots ? (
              <p className="loading-line"><LoaderCircle className="spin" /> Consultando mesas…</p>
            ) : (
              <TablePicker
                tables={tables}
                reservedTables={reservedTables}
                selected={form.tableId}
                onSelect={tableId => setForm(current => ({ ...current, tableId }))}
              />
            )}

            <div className="legend" aria-label="Leyenda de mesas">
              <span><i className="free" /> Libre</span>
              <span><i className="reserved" /> Reservada</span>
              <span><i className="occupied" /> Ocupada</span>
            </div>

            <div className="form-grid">
              <label>
                Nombre
                <input
                  name="customerName"
                  autoComplete="name"
                  maxLength="60"
                  value={form.customerName}
                  onChange={update}
                  required
                />
              </label>
              <label>
                Número de móvil
                <input
                  name="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="600 000 000"
                  value={form.customerPhone}
                  onChange={update}
                  required
                />
              </label>
              <label>
                Personas
                <input
                  name="people"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="12"
                  value={form.people}
                  onChange={update}
                  required
                />
              </label>
              <label>
                Mesa seleccionada
                <input value={form.tableId || 'Selecciona una mesa verde'} readOnly />
              </label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary" disabled={submitting || loadingSlots}>
              {submitting ? <LoaderCircle className="spin" /> : <CalendarDays />}
              {submitting ? 'Reservando…' : 'Confirmar reserva'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState('customer');
  const [view, setView] = useState('menu');
  const [products, setProducts] = useState([]);
  const [tables, setTables] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [dataError, setDataError] = useState('');
  const [notice, setNotice] = useState('');
  const [reservationOpen, setReservationOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [committedOrder, setCommittedOrder] = useState(null);
  const [storageStatus, setStorageStatus] = useState('idle');
  const [whatsappOpened, setWhatsappOpened] = useState(false);
  const [formError, setFormError] = useState('');
  const [orderForm, setOrderForm] = useState({
    customerName: '',
    customerPhone: '',
    serviceType: 'pickup',
    tableId: ''
  });
  const orderIdRef = useRef(null);
  const orderPromiseRef = useRef(null);

  useEffect(() => {
    let productsReady = false;
    let tablesReady = false;
    const finishLoading = () => {
      if (productsReady && tablesReady) setLoading(false);
    };

    const unsubscribeProducts = subscribeProducts(
      (nextProducts, fromCache) => {
        productsReady = true;
        setProducts(nextProducts);
        setOffline(Boolean(fromCache));
        finishLoading();
      },
      () => {
        setDataError('La carta de Google Sheets no está disponible; se muestra una copia local temporal.');
      }
    );
    let unsubscribeTables = () => {};
    if (isFirebaseConfigured) {
      unsubscribeTables = subscribeTables(
        (nextTables, fromCache) => {
          tablesReady = true;
          setTables(nextTables);
          setOffline(current => current || (fromCache && !navigator.onLine));
          finishLoading();
        },
        () => {
          tablesReady = true;
          setTables(INITIAL_TABLES);
          setDataError('No se pudieron actualizar las mesas; se muestra la configuración local.');
          finishLoading();
        }
      );
    } else {
      tablesReady = true;
      setTables(INITIAL_TABLES);
      finishLoading();
    }

    return () => {
      unsubscribeProducts();
      unsubscribeTables();
    };
  }, []);

  useEffect(() => {
    if (mode === 'waiter') {
      setOrderForm(current => ({ ...current, serviceType: 'table' }));
    }
  }, [mode]);

  useEffect(() => {
    if (!products.length) return;
    const adjusted = products.some(product =>
      product.trackStock && (cart[product.id] || 0) > product.stock
    );
    if (!adjusted) return;

    setCart(current => {
      const next = { ...current };
      for (const product of products) {
        if (product.trackStock && (next[product.id] || 0) > product.stock) {
          if (product.stock > 0) next[product.id] = product.stock;
          else delete next[product.id];
        }
      }
      return next;
    });
    setNotice('El stock cambió desde otro dispositivo. Hemos actualizado tu carrito.');
  }, [products, cart]);

  useEffect(() => {
    const onPopState = event => {
      const screen = event.state?.screen;
      setHelpOpen(screen === 'help');
      setReservationOpen(screen === 'reservation');
      setView(screen === 'checkout' ? 'checkout' : 'menu');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const selected = useMemo(
    () => products.filter(product => cart[product.id]),
    [products, cart]
  );
  const count = Object.values(cart).reduce((sum, value) => sum + value, 0);
  const total = useMemo(
    () => selected.reduce((sum, product) => sum + product.price * cart[product.id], 0),
    [selected, cart]
  );

  const notify = message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const changeQuantity = (product, delta) => {
    setCart(current => {
      const currentQuantity = current[product.id] || 0;
      const max = product.trackStock ? product.stock : 20;
      const nextQuantity = Math.max(0, Math.min(max, currentQuantity + delta));
      if (delta > 0 && currentQuantity >= max) {
        notify(product.trackStock ? 'No quedan más unidades disponibles.' : 'Máximo 20 unidades por producto.');
        return current;
      }
      const next = { ...current, [product.id]: nextQuantity };
      if (!nextQuantity) delete next[product.id];
      setCommittedOrder(null);
      setStorageStatus('idle');
      orderIdRef.current = null;
      return next;
    });
  };

  const openCheckout = () => {
    setCommittedOrder(null);
    setFormError('');
    window.history.pushState({ screen: 'checkout' }, '');
    setView('checkout');
  };

  const backToMenu = () => {
    if (view === 'checkout') window.history.back();
    else setView('menu');
  };

  const openReservation = () => {
    window.history.pushState({ screen: 'reservation' }, '');
    setReservationOpen(true);
  };

  const closeReservation = () => {
    if (reservationOpen) window.history.back();
  };

  const openHelp = () => {
    window.history.pushState({ screen: 'help' }, '');
    setHelpOpen(true);
  };

  const closeHelp = () => {
    if (helpOpen) window.history.back();
  };

  const reserveFromHelp = () => {
    window.history.replaceState({ screen: 'reservation' }, '');
    setHelpOpen(false);
    setView('menu');
    setReservationOpen(true);
  };

  const updateOrderForm = event => {
    const { name, value } = event.target;
    setOrderForm(current => ({ ...current, [name]: value }));
    setFormError('');
  };

  const validateOrder = () => {
    if (!count) return 'Añade al menos un producto.';
    if (orderForm.customerName.trim().length < 2) return 'Escribe un nombre válido.';
    if (!isValidMobile(orderForm.customerPhone)) return 'Escribe un móvil español válido de 9 cifras.';
    if ((mode === 'waiter' || orderForm.serviceType === 'table') && !orderForm.tableId) {
      return 'Selecciona una mesa.';
    }
    return '';
  };

  const openExistingWhatsApp = order => {
    const popup = window.open(whatsappUrl(order), '_blank', 'noopener,noreferrer');
    setWhatsappOpened(Boolean(popup));
    if (!popup) notify('El navegador bloqueó la ventana. Pulsa “Abrir WhatsApp”.');
  };

  const confirmAndOpenWhatsApp = async () => {
    const validation = validateOrder();
    if (validation) {
      setFormError(validation);
      return;
    }
    if (committedOrder) {
      openExistingWhatsApp(committedOrder);
      return;
    }
    if (orderPromiseRef.current) return;

    setFormError('');
    if (!orderIdRef.current) orderIdRef.current = createOrderId();

    let draft;
    try {
      draft = buildOrderDraft({
        cart,
        products,
        customerName: orderForm.customerName,
        customerPhone: orderForm.customerPhone,
        serviceType: mode === 'waiter' ? 'table' : orderForm.serviceType,
        tableId: orderForm.tableId,
        source: mode,
        orderId: orderIdRef.current
      });
    } catch (orderError) {
      setFormError(orderError.message || 'No se pudo preparar el pedido.');
      return;
    }

    const pendingWindow = window.open(whatsappUrl(draft), '_blank', 'noopener,noreferrer');
    setWhatsappOpened(Boolean(pendingWindow));
    setCommittedOrder(draft);
    setStorageStatus('saving');
    setProcessing(true);
    const task = recordOrder(draft);
    orderPromiseRef.current = task;

    try {
      const order = await task;
      setCommittedOrder(order);
      setStorageStatus('saved');
      setCart({});
      notify('Pedido registrado en Google Sheets.');
    } catch (orderError) {
      setStorageStatus('failed');
      setFormError(`WhatsApp sigue disponible, pero el pedido no se ha registrado ni ha descontado stock: ${orderError.message || 'error de Google Sheets'}`);
    } finally {
      setProcessing(false);
      orderPromiseRef.current = null;
    }
  };

  const retryRecordOrder = async () => {
    if (!committedOrder || orderPromiseRef.current) return;
    setProcessing(true);
    setStorageStatus('saving');
    setFormError('');
    const task = recordOrder(committedOrder);
    orderPromiseRef.current = task;
    try {
      const order = await task;
      setCommittedOrder(order);
      setStorageStatus('saved');
      setCart({});
      notify('Pedido registrado en Google Sheets.');
    } catch (orderError) {
      setStorageStatus('failed');
      setFormError(`WhatsApp sigue disponible, pero el registro ha vuelto a fallar: ${orderError.message || 'error de Google Sheets'}`);
    } finally {
      setProcessing(false);
      orderPromiseRef.current = null;
    }
  };

  const copyCommittedOrder = async () => {
    if (!committedOrder) return;
    try {
      await copyText(buildOrderText(committedOrder));
      notify('Pedido copiado.');
    } catch {
      setFormError('No se pudo copiar automáticamente. Abre WhatsApp y copia el texto allí.');
    }
  };

  const startAnotherOrder = () => {
    setCommittedOrder(null);
    setStorageStatus('idle');
    setWhatsappOpened(false);
    setFormError('');
    setCart({});
    orderIdRef.current = null;
    setView('menu');
    window.history.back();
  };

  if (loading) {
    return (
      <main className="shell centered">
        <LoaderCircle className="spin hero-loader" />
        <h1>CAFETERÍA XIMOSAI</h1>
        <p>Cargando la carta en tiempo real…</p>
      </main>
    );
  }

  if (dataError && !products.length) {
    return (
      <main className="shell centered error-screen">
        <WifiOff size={48} />
        <h1>No podemos cargar la carta</h1>
        <p>{dataError}</p>
        <button className="primary" onClick={() => window.location.reload()}>Reintentar</button>
      </main>
    );
  }

  if (view === 'checkout') {
    return (
      <main className="shell">
        <header className="topbar">
          <button className="icon-button" onClick={backToMenu} aria-label="Volver a la carta">
            <ChevronLeft />
          </button>
          <div>
            <span className="eyebrow">CAFETERÍA XIMOSAI</span>
            <h1>Tu pedido</h1>
          </div>
          <ShoppingBag />
        </header>

        {mode === 'waiter' && <div className="waiter-banner">MODO CAMARERO</div>}

        <section className="checkout-card">
          {committedOrder ? (
            <div className="success-panel order-success">
              <CheckCircle2 size={52} />
              <span className="eyebrow">{committedOrder.orderCode}</span>
              <h2>{storageStatus === 'saved' ? 'Pedido registrado' : 'WhatsApp preparado'}</h2>
              <p>
                {storageStatus === 'saved' && 'Google Sheets ha guardado el pedido y actualizado el stock.'}
                {storageStatus === 'saving' && 'Estamos registrando el pedido en Google Sheets sin bloquear WhatsApp.'}
                {storageStatus === 'failed' && 'El registro ha fallado, pero puedes enviar o copiar el pedido por WhatsApp.'}
                {!whatsappOpened && ' Abre WhatsApp para continuar.'}
              </p>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="actions">
                <a
                  className="primary whatsapp"
                  href={whatsappUrl(committedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWhatsappOpened(true)}
                >
                  <MessageCircle /> Abrir WhatsApp
                </a>
                <button className="secondary" onClick={copyCommittedOrder}>
                  <Copy /> Copiar pedido
                </button>
                {storageStatus === 'failed' && (
                  <button className="secondary" disabled={processing} onClick={retryRecordOrder}>
                    {processing ? <LoaderCircle className="spin" /> : <WifiOff />}
                    Reintentar registro
                  </button>
                )}
                <button className="secondary" onClick={startAnotherOrder}>
                  <Plus /> Hacer otro pedido
                </button>
              </div>
            </div>
          ) : (
            <>
              {selected.length === 0 ? (
                <p className="empty">Todavía no has añadido nada.</p>
              ) : selected.map(product => (
                <article className="checkout-row" key={product.id}>
                  <img src={product.imageUrl} alt="" />
                  <div className="checkout-copy">
                    <strong>{product.name}</strong>
                    <span>{cart[product.id]} × {money.format(product.price)}</span>
                  </div>
                  <strong>{money.format(product.price * cart[product.id])}</strong>
                  <button
                    className="trash"
                    onClick={() => changeQuantity(product, -cart[product.id])}
                    aria-label={`Eliminar ${product.name}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              ))}

              <div className="total"><span>Total</span><strong>{money.format(total)}</strong></div>

              <section className="order-form" aria-labelledby="order-details">
                <h2 id="order-details">Datos del pedido</h2>
                <div className="form-grid">
                  <label>
                    Nombre
                    <input
                      name="customerName"
                      autoComplete="name"
                      maxLength="60"
                      value={orderForm.customerName}
                      onChange={updateOrderForm}
                      required
                    />
                  </label>
                  <label>
                    Número de móvil
                    <input
                      name="customerPhone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="600 000 000"
                      value={orderForm.customerPhone}
                      onChange={updateOrderForm}
                      required
                    />
                  </label>
                </div>

                {mode === 'customer' ? (
                  <fieldset className="service-options">
                    <legend>Tipo de servicio</legend>
                    <label>
                      <input
                        type="radio"
                        name="serviceType"
                        value="table"
                        checked={orderForm.serviceType === 'table'}
                        onChange={updateOrderForm}
                      />
                      <UtensilsCrossed /> Consumir en mesa
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="serviceType"
                        value="pickup"
                        checked={orderForm.serviceType === 'pickup'}
                        onChange={updateOrderForm}
                      />
                      <ShoppingBag /> Recoger en el local
                    </label>
                  </fieldset>
                ) : (
                  <p className="waiter-help">El camarero debe elegir la mesa del pedido.</p>
                )}

                {(mode === 'waiter' || orderForm.serviceType === 'table') && (
                  <div className="order-table-picker">
                    <h3>Selecciona la mesa</h3>
                    <TablePicker
                      tables={tables}
                      reservedTables={new Set()}
                      selected={orderForm.tableId}
                      onSelect={tableId => setOrderForm(current => ({ ...current, tableId }))}
                      compact
                    />
                  </div>
                )}
              </section>

              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="actions">
                <button
                  className="primary whatsapp"
                  disabled={!count || processing}
                  onClick={confirmAndOpenWhatsApp}
                >
                  {processing ? <LoaderCircle className="spin" /> : <MessageCircle />}
                  {processing ? 'Preparando…' : 'Confirmar y abrir WhatsApp'}
                </button>
                <button className="secondary" disabled>
                  <Copy /> Copiar pedido (disponible al confirmar)
                </button>
              </div>
              <p className="privacy">
                WhatsApp se abre primero, dirigido al 660 853 782. El pedido y el stock se
                registran después en Google Sheets mediante el backend seguro de Vercel.
              </p>
            </>
          )}
        </section>
        <HelpButton onClick={openHelp} />
        {helpOpen && <HelpModal onClose={closeHelp} onReserve={reserveFromHelp} />}
        {notice && <div className="toast" role="status">{notice}</div>}
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="hero">
        <div className="brand"><span className="dot" /> CAFETERÍA XIMOSAI</div>
        <div className="mode-switch" aria-label="Seleccionar modo">
          <button
            className={mode === 'customer' ? 'active' : ''}
            onClick={() => setMode('customer')}
          >
            <Coffee /> Cliente
          </button>
          <button
            className={mode === 'waiter' ? 'active' : ''}
            onClick={() => setMode('waiter')}
          >
            <UtensilsCrossed /> Camarero
          </button>
        </div>
        {mode === 'waiter' && <div className="waiter-banner">MODO CAMARERO</div>}
        {offline && <p className="offline"><WifiOff /> Actualización remota no disponible: mostrando una copia temporal.</p>}
        <div className="hero-copy">
          <span className="eyebrow">{sourceLabel(mode)} · Carta digital</span>
          <h1>Desayunos y algo más</h1>
          <p>Recién preparados para disfrutar en el local o recoger.</p>
        </div>
        {mode === 'customer' && (
          <button className="reserve-button" onClick={openReservation}>
            <CalendarDays /> Reservar mesa
          </button>
        )}
      </header>

      <section className="grid" aria-label="Carta">
        {products.map(product => {
          const quantity = cart[product.id] || 0;
          const soldOut = product.trackStock && product.stock <= 0;
          return (
            <article className={`product ${soldOut ? 'sold-out' : ''}`} key={product.id}>
              <div className="image-wrap">
                <img src={product.imageUrl} alt={product.name} loading="lazy" />
                {product.trackStock && (
                  <span className={soldOut ? 'stock sold-out' : 'stock'}>
                    {soldOut ? 'Agotado' : `${product.stock} disponibles`}
                  </span>
                )}
              </div>
              <div className="product-body">
                <div className="category">{product.category === 'food' ? 'Comida' : 'Bebida'}</div>
                <h2>{product.name}</h2>
                <p>{product.description}</p>
                <div className="product-footer">
                  <strong>{money.format(product.price)}</strong>
                  <div className="stepper">
                    <button
                      onClick={() => changeQuantity(product, -1)}
                      disabled={!quantity}
                      aria-label={`Quitar ${product.name}`}
                    >
                      <Minus size={16} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      className="add"
                      onClick={() => changeQuantity(product, 1)}
                      disabled={soldOut || (product.trackStock && quantity >= product.stock)}
                      aria-label={`Añadir ${product.name}`}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className="cartbar">
        <div>
          <span>{mode === 'waiter' ? 'Pedido de camarero' : 'Tu pedido'}</span>
          <strong>{money.format(total)}</strong>
        </div>
        <button onClick={openCheckout} disabled={!count}>
          Ver pedido <span>{count}</span>
        </button>
      </footer>

      <HelpButton onClick={openHelp} />

      {reservationOpen && (
        <ReservationModal
          tables={tables}
          onClose={closeReservation}
          notify={notify}
        />
      )}
      {helpOpen && <HelpModal onClose={closeHelp} onReserve={reserveFromHelp} />}
      {notice && <div className="toast" role="status">{notice}</div>}
    </main>
  );
}
