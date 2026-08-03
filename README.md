# CAFETERÍA XIMOSAI

Carta digital móvil para clientes y camareros, con catálogo, stock y reservas.
Puede funcionar con Google Sheets como panel y base de datos visible, o con
Firebase Firestore como alternativa. La web se despliega en Vercel.

## Funcionalidad

- Carta en español con identidad visual verde oscuro y diseño responsive.
- Stock compartido en tiempo real para comida; las bebidas no controlan stock.
- Pedido atómico: valida existencias, guarda el pedido y descuenta stock una
  sola vez antes de preparar WhatsApp.
- Modos Cliente y Camarero. El camarero debe seleccionar una mesa.
- Recogida en el local o servicio en mesa.
- Reservas por fecha, hora y mesa con disponibilidad en tiempo real.
- Miniplano de T1, T2, I1 e I2: verde libre, amarillo reservado y rojo ocupado.
- Datos privados de pedidos y reservas sin lectura pública.

WhatsApp se dirige al `+34 660 853 782`. Abrirlo no significa que el mensaje se
haya enviado, por eso el pedido se guarda inicialmente con estado
`whatsapp_pending`.

## Desarrollo local

Requisitos: Node.js 20 o superior, pnpm y, solo para probar las reglas, Java 21.

```bash
pnpm install --frozen-lockfile
copy .env.example .env.local
pnpm run dev
```

Para utilizar Google Sheets, publica el proyecto incluido en [`apps-script/`](apps-script/README.md)
y añade su URL a `.env.local`:

```text
VITE_SHEETS_API_URL=https://script.google.com/macros/s/.../exec
```

Cuando esta variable existe, la aplicación utiliza Google Sheets. Si está
vacía, mantiene el funcionamiento anterior con Firebase. No añadas cuentas de
servicio ni claves privadas.

Variables:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_USE_FIREBASE_EMULATOR=false
```

## Firebase

Proyecto: `cafeteria-ximosai`  
Firestore: base `(default)`, modo Native/Standard, región `europe-southwest1`.

Colecciones:

- `products`: catálogo público activo y stock.
- `orders`: pedido privado con PII, líneas, total, origen y estado.
- `stockCommits`: comprobante privado que vincula cada pedido con sus descensos
  de stock.
- `tables`: T1, T2, I1 e I2 y su estado operativo.
- `reservationSlots`: ocupación pública por franja, sin PII.
- `reservations`: detalle privado con nombre y teléfono.

El pedido usa una transacción de Firestore: lee precios y stock actuales,
rechaza insuficiencia, reduce exclusivamente comida y crea `orders` y
`stockCommits` en el mismo commit. El identificador del pedido se conserva
durante el envío para evitar dobles descuentos.

La reserva usa otra transacción. El ID combina mesa, fecha y hora, de modo que
dos clientes no pueden reservar la misma mesa y franja.

## Google Sheets

La hoja nativa `Gestión Cafetería XIMOSAI` contiene Productos, Pedidos, Mesas,
Reservas, Resumen diario y Configuración. Apps Script actúa como API y usa un
bloqueo durante pedidos y reservas para evitar dos descuentos de stock o dos
reservas simultáneas.

- Los cambios de precio, stock o disponibilidad se hacen en la hoja.
- Los pedidos y reservas se añaden automáticamente a sus pestañas.
- Firebase permanece disponible como respaldo durante la transición.
- La hoja no debe publicarse ni compartirse de forma pública.

Semilla y reglas:

```bash
pnpm run seed:firestore
pnpm exec firebase deploy --only firestore --project cafeteria-ximosai
```

La semilla es idempotente: solo crea los productos o mesas que falten. No
repone stock existente.

## Pruebas

```bash
pnpm run test
pnpm run test:rules
pnpm run build
```

`test:rules` arranca el emulador de Firestore y comprueba:

- catálogo público y bloqueo de lecturas con PII;
- pedido válido y descenso atómico 20 → 19;
- protección ante reintentos, stock negativo, aumentos o descensos aislados;
- rechazo de precios, esquemas y tamaños manipulados;
- reserva válida y rechazo de una reserva duplicada.

La auditoría y sus riesgos residuales están en
[`docs/FIRESTORE_RULES_AUDIT.md`](docs/FIRESTORE_RULES_AUDIT.md).

## Despliegue

Vercel debe tener las seis variables `VITE_FIREBASE_*` en Production, Preview y
Development. El comando de compilación es `pnpm run build` y el directorio de
salida es `dist`.

Las variables del SDK web de Firebase son configuración pública, no secretos.
`.env.local` permanece ignorado por Git.

## Limitaciones y siguiente fase administrativa

La versión actual permite pedidos y reservas públicos sin iniciar sesión. Las
reglas validan forma, precios, límites, transacciones y privacidad, pero un
actor automatizado todavía podría generar pedidos válidos para agotar stock o
llenar franjas. Firebase App Check, control de abuso y un backend confiable
quedan pendientes antes de una difusión amplia.

La futura administración debe incorporar Firebase Authentication y roles para:

- reponer stock y activar/desactivar productos;
- cancelar pedidos y devolver stock de forma atómica;
- marcar pedidos completados;
- cambiar mesas entre libre, reservada y ocupada;
- consultar pedidos y reservas privadas;
- gestionar anulaciones de reservas.

Android está fuera del alcance de esta versión y no se modifica.
