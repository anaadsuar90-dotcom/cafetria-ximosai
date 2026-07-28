# CAFETERÍA XIMOSAI — instrucciones para agentes

Este repositorio contiene una aplicación web React/Vite desplegada en Vercel y una versión Android. Para cambios que impliquen datos compartidos entre dispositivos, usar Firebase y activar las skills oficiales de Firebase cuando estén disponibles.

## Arquitectura prevista

- Frontend web: React + Vite en Vercel.
- Base de datos compartida: Cloud Firestore.
- Autenticación futura: Firebase Authentication para administrador y camarero.
- Pedidos: se registran primero en Firestore y después se abre WhatsApp con el resumen.
- Stock: solo productos de comida; actualización mediante transacción atómica.
- Mesas: T1, T2, I1 e I2 con estados `libre`, `reservada` y `ocupada`.
- Reservas: nombre, teléfono, fecha, hora, personas y mesa.

## Reglas obligatorias

1. Nunca guardar claves privadas, cuentas de servicio ni secretos en GitHub.
2. Las variables web de Firebase deben ir en variables de entorno `VITE_FIREBASE_*` de Vercel.
3. Usar Firestore Security Rules con mínimo privilegio.
4. El cliente puede leer productos, stock y disponibilidad; no puede modificar stock directamente.
5. El descuento de stock debe ejecutarse en servidor o transacción segura al confirmar el pedido.
6. Impedir stock negativo y pedidos superiores a existencias.
7. Mantener las bebidas sin control de stock, salvo cambio explícito.
8. Probar con Firebase Emulator Suite antes de producción cuando sea posible.
9. Conservar la salida por WhatsApp al número de negocio configurado, sin incluir credenciales.
10. Documentar cualquier colección o regla nueva en `docs/FIREBASE_XIMOSAI.md`.

## Skills recomendadas

Repositorio oficial: `firebase/agent-skills`.

Para Codex:

```bash
codex plugin marketplace add firebase/skills
codex plugin add firebase@firebase
```

Skills especialmente relevantes:

- `firebase-basics`
- `firebase-firestore`
- `firebase-auth-basics`
- `firebase-security-rules-auditor`

Antes de modificar Firestore, identificar la edición de la base de datos y leer la referencia web correspondiente de la skill oficial.
