# Firebase — CAFETERÍA XIMOSAI

## Estado desplegado

- Proyecto: `cafeteria-ximosai`
- Plan: Spark, sin facturación Blaze
- Firestore: Native/Standard, base `(default)`
- Región: `europe-southwest1` (Madrid)
- Firebase Hosting: no utilizado; la web se sirve desde Vercel
- Analytics y Gemini: desactivados

## Modelo

### `products/{productId}`

Catálogo público activo. Incluye `name`, `description`, `category`, `price`,
`imageUrl`, `active`, `trackStock`, `stock`, `initialStock`, `createdAt` y
`updatedAt`. La comida empieza en 20; Café y Manzanilla usan
`trackStock: false` y `stock: null`.

### `orders/{orderId}`

Documento privado con nombre, teléfono, origen (`customer` o `waiter`),
servicio, mesa, líneas, cantidades, total, deltas de stock, fechas y estado
`whatsapp_pending`.

### `stockCommits/{orderId}`

Comprobante privado creado en la misma transacción que el pedido. Las reglas lo
usan para demostrar que cada descenso corresponde exactamente a ese pedido.

### `tables/{tableId}`

T1 y T2 en terraza; I1 e I2 en interior. Estados: `free`, `reserved` u
`occupied`.

### `reservationSlots/{slotKey}`

Índice público sin PII para que todos los móviles vean disponibilidad en tiempo
real. La clave es `MESA_YYYY-MM-DD_HH-MM`.

### `reservations/{slotKey}`

Detalle privado con nombre, móvil y número de personas. Se crea atómicamente
con su `reservationSlots`.

## Seguridad y privacidad

Las reglas desplegadas:

- permiten consultar únicamente catálogo/mesas activos y slots sin PII;
- deniegan toda lectura pública de pedidos, comprobantes y reservas privadas;
- validan esquemas cerrados, tipos, longitudes y valores permitidos;
- comparan nombre y precio de cada línea con el catálogo;
- solo permiten reducir stock, nunca aumentarlo, y únicamente dentro del commit
  del pedido correspondiente;
- bloquean actualizaciones y borrados públicos;
- impiden crear dos reservas para la misma mesa y franja.

La carta no requiere login. Esta decisión permite pedir y reservar, pero deja
pendiente la protección frente a automatización maliciosa. App Check ayuda a
reducir tráfico no legítimo, aunque no sustituye la autorización. Para una
operación amplia se recomienda mover las escrituras a un backend confiable,
añadir control de abuso y habilitar Authentication con roles.

Consulta la evaluación completa en
[`FIRESTORE_RULES_AUDIT.md`](FIRESTORE_RULES_AUDIT.md).

## Operación

```bash
pnpm run seed:firestore
pnpm run test:rules
pnpm exec firebase deploy --only firestore --project cafeteria-ximosai
```

La semilla solo crea documentos ausentes. No restablece stock ni sobrescribe
mesas existentes.

## Próxima fase

El panel administrativo deberá usar Firebase Authentication y autorización por
rol para ver PII, reponer o corregir stock, cancelar pedidos con devolución,
completar pedidos, gestionar reservas y cambiar el estado de las mesas.
