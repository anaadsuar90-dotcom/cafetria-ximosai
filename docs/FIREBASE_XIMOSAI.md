# Plan Firebase — CAFETERÍA XIMOSAI

## Objetivo

Compartir stock, pedidos, mesas y reservas entre todos los móviles, manteniendo la web en Vercel y dejando preparada una futura administración mediante ChatGPT/Codex.

## Colecciones propuestas

### `products`

- `id`
- `name`
- `category`: `food` o `drink`
- `price`
- `imageUrl`
- `active`
- `stockControlled`
- `stock`
- `updatedAt`

Stock inicial de los productos de comida: 20. Las bebidas tendrán `stockControlled: false`.

### `orders`

- `status`: `pending`, `confirmed`, `cancelled`, `completed`
- `source`: `customer` o `waiter`
- `tableId` o `pickup`
- `customerName`
- `customerPhone`
- `items`
- `total`
- `createdAt`
- `whatsappOpenedAt`

### `tables`

Documentos: `T1`, `T2`, `I1`, `I2`.

- `zone`: `terrace` o `inside`
- `status`: `free`, `reserved`, `occupied`
- `reservationId`
- `updatedAt`

### `reservations`

- `tableId`
- `name`
- `phone`
- `date`
- `time`
- `people`
- `status`
- `createdAt`

## Flujo seguro de pedido

1. El usuario añade productos localmente al carrito.
2. Al confirmar, una operación atómica verifica las existencias.
3. Se crea el pedido y se descuenta el stock en la misma operación.
4. Solo tras confirmarse en Firestore se abre WhatsApp con el pedido preparado.
5. Si no hay stock suficiente, no se abre WhatsApp y se actualiza la carta.

Abrir WhatsApp no confirma que el usuario haya pulsado «Enviar». Por ello, inicialmente el pedido quedará como `confirmed_whatsapp_opened`; más adelante el administrador podrá cancelarlo y reponer stock si fuera necesario.

## Seguridad

- La configuración pública del SDK web no se considera una contraseña, pero nunca se debe incluir una clave de cuenta de servicio en el frontend.
- Escrituras sensibles mediante Cloud Functions o reglas estrictas.
- Administrador y camarero con Firebase Authentication y roles personalizados en una fase posterior.
- App Check recomendado antes de uso real.

## Variables de Vercel

```text
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

## Próxima ejecución

1. Crear proyecto en Firebase Console.
2. Registrar una aplicación web.
3. Crear Firestore.
4. Elegir ubicación europea adecuada.
5. Facilitar únicamente el bloque público de configuración web.
6. Añadir variables a Vercel.
7. Implementar colecciones, reglas, transacción de stock y reservas.
8. Probar desde dos móviles distintos.

## Herramientas de agentes

Usar el repositorio oficial `firebase/agent-skills`. Para Codex:

```bash
codex plugin marketplace add firebase/skills
codex plugin add firebase@firebase
```

El repositorio `google/mcp` es un índice de servidores MCP de Google. Para esta aplicación interesan principalmente Firestore, Firebase Agent Skills y, en una fase futura, Cloud Run si se crea un MCP remoto propio.
