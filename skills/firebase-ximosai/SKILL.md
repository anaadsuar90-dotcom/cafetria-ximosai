---
name: firebase-ximosai
description: Implementa Firebase en aplicaciones XIMOSAI, especialmente Firestore compartido para stock, pedidos, mesas y reservas. Úsala al conectar una app React/Vite o Android con Firebase, diseñar colecciones, escribir reglas, crear transacciones de stock o preparar despliegues en Vercel.
compatibility: Requiere acceso al repositorio y, para operaciones reales, un proyecto Firebase autorizado. Complementar con las skills oficiales de firebase/agent-skills.
---

# Firebase XIMOSAI

## Activación

Activa esta skill cuando una aplicación XIMOSAI necesite datos compartidos entre varios móviles, autenticación, stock, reservas, pedidos o administración.

## Antes de escribir código

1. Confirma el repositorio y la aplicación objetivo.
2. Comprueba si ya existe un proyecto Firebase y una aplicación web registrada.
3. No solicites ni aceptes contraseñas, códigos 2FA, enlaces de verificación ni claves de cuentas de servicio.
4. Solicita únicamente la configuración pública del SDK web o acceso autorizado mediante Firebase CLI.
5. Lee las skills oficiales relevantes de `firebase/agent-skills`, en especial `firebase-basics`, `firebase-firestore`, `firebase-auth-basics` y `firebase-security-rules-auditor`.

## Patrón de arquitectura

- React/Vite alojado en Vercel.
- Firestore como fuente compartida de verdad.
- Firebase Authentication para roles futuros.
- Variables `VITE_FIREBASE_*` almacenadas en Vercel.
- Operaciones sensibles protegidas por reglas o funciones de servidor.

## Stock

- Controlar stock solo cuando `stockControlled` sea `true`.
- Verificar y descontar stock de forma atómica al registrar el pedido.
- Nunca permitir valores negativos.
- Si falla cualquier producto, cancelar toda la operación.
- No descontar stock solo por añadir al carrito.

## Pedidos y WhatsApp

- Registrar el pedido antes de abrir WhatsApp.
- Guardar un identificador de pedido y el momento en que se abrió WhatsApp.
- Generar un mensaje con mesa o recogida, artículos, cantidades, total y origen (`customer` o `waiter`).
- No afirmar que WhatsApp fue enviado; solo que la conversación se abrió con el texto preparado.

## Mesas y reservas

Estados permitidos: `free`, `reserved`, `occupied`.

Mesas iniciales:

- Terraza: `T1`, `T2`.
- Interior: `I1`, `I2`.

Evitar reservas dobles mediante transacción o validación en servidor.

## Seguridad

- Nunca subir `.env`, claves privadas o JSON de cuenta de servicio.
- Aplicar mínimo privilegio.
- Auditar reglas antes de producción.
- Recomendar App Check cuando la app vaya a usarse públicamente.
- Separar permisos de cliente, camarero y administrador.

## Entrega

Al terminar una integración:

1. Actualiza `docs/FIREBASE_XIMOSAI.md`.
2. Indica qué variables debe añadir el propietario en Vercel.
3. Prueba desde al menos dos sesiones o dispositivos.
4. Verifica que stock y mesas se actualizan en tiempo real.
5. Revisa que el despliegue público no exija inicio de sesión en Vercel.
