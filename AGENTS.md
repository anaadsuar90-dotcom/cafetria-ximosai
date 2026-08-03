# CAFETERÍA XIMOSAI — instrucciones para agentes

Este repositorio contiene una aplicación web React/Vite desplegada en Vercel y una versión Android. Para el prototipo funcional, Google Sheets + Apps Script es el origen de datos preferente y Firebase se conserva como alternativa. No eliminar el trabajo de Firebase durante la transición.

## Arquitectura prevista

- Frontend web: React + Vite en Vercel.
- Panel y datos del prototipo: Google Sheets + Apps Script.
- Alternativa técnica conservada: Cloud Firestore.
- Autenticación futura: Firebase Authentication para administrador y camarero.
- Pedidos: se registran primero en el origen de datos activo y después se abre WhatsApp con el resumen.
- Stock: solo productos de comida; actualización mediante bloqueo de Apps Script o transacción de Firestore.
- Mesas: T1, T2, I1 e I2 con estados `libre`, `reservada` y `ocupada`.
- Reservas: nombre, teléfono, fecha, hora, personas y mesa.

## Reglas obligatorias

1. Nunca guardar claves privadas, cuentas de servicio ni secretos en GitHub.
2. La hoja de gestión debe permanecer privada; solo Apps Script se publica como aplicación web.
3. Si existe `VITE_SHEETS_API_URL`, la web usa Google Sheets; si no, puede utilizar Firebase.
4. Las variables web de Firebase deben ir en variables de entorno `VITE_FIREBASE_*` de Vercel.
5. Usar Firestore Security Rules con mínimo privilegio cuando Firebase esté activo.
6. El descuento de stock debe ejecutarse con transacción o bloqueo al confirmar el pedido.
7. Impedir stock negativo y pedidos superiores a existencias.
8. Mantener las bebidas sin control de stock, salvo cambio explícito.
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
