# Auditoría de reglas de Firestore

Fecha: 2026-07-28  
Ámbito: `firestore.rules` y flujos web de catálogo, pedidos y reservas.

```json
{
  "score": 3,
  "summary": "Las reglas protegen la confidencialidad de pedidos y reservas, validan tipos, tamaños, campos, precios y escrituras atómicas, y bloquean todas las mutaciones posteriores desde el cliente. El riesgo residual es de integridad y abuso: al ser una carta pública sin autenticación ni backend confiable, un actor puede crear pedidos o reservas formalmente válidos para agotar stock o bloquear franjas.",
  "findings": [
    {
      "check": "Update Bypass",
      "severity": "minor",
      "issue": "No hay bypass de actualización: orders, stockCommits, reservations y reservationSlots no admiten update; products solo admite descensos acoplados a un pedido atómico. La administración legítima tampoco puede cancelar o reponer desde la aplicación actual.",
      "recommendation": "Añadir una ruta administrativa autenticada con roles y operaciones de backend para cancelación, reposición y cambios de estado."
    },
    {
      "check": "Authority Source",
      "severity": "major",
      "issue": "Los pedidos y reservas son necesariamente públicos y no se basan en roles autodeclarados, pero cualquier cliente anónimo puede crear un pedido formalmente válido que descuente stock o una reserva que ocupe una franja.",
      "recommendation": "Antes de una difusión amplia, colocar estas escrituras detrás de un backend confiable con controles de abuso; añadir App Check como señal complementaria y límites operativos."
    },
    {
      "check": "Business Logic vs. Rules",
      "severity": "minor",
      "issue": "Los flujos actuales están soportados y la PII no es legible públicamente. Las reglas solo validan el formato de fecha y hora, no que la reserva sea futura ni que esté dentro del horario comercial.",
      "recommendation": "Validar horario y antelación en un backend confiable que use tiempo del servidor."
    },
    {
      "check": "Storage Abuse",
      "severity": "minor",
      "issue": "Nombres, teléfonos, listas, cantidades, productos y campos están limitados, pero no existe cuota por dispositivo, IP o ventana de tiempo.",
      "recommendation": "Añadir rate limiting, monitorización y alertas; conservar los límites actuales de reglas."
    },
    {
      "check": "Type Safety",
      "severity": "minor",
      "issue": "Los campos sensibles tienen comprobaciones de tipo, listas permitidas, hasOnly y límites. La validación de calendario es sintáctica, no semántica.",
      "recommendation": "Mantener las pruebas del emulador y añadir validación semántica del lado servidor."
    },
    {
      "check": "Field-Level vs. Identity-Level Security",
      "severity": "minor",
      "issue": "No se usa hasOnly como sustituto de propiedad: no existen documentos de usuario editables y las lecturas privadas están denegadas. Falta todavía un modelo de identidad para administración y camareros.",
      "recommendation": "Introducir Firebase Authentication, custom claims o roles administrados desde servidor y pruebas de aislamiento por rol."
    }
  ]
}
```

## Controles comprobados

- Lectura pública limitada a productos y mesas activos, y slots sin PII.
- Lectura de `orders`, `stockCommits` y `reservations` denegada.
- Esquemas cerrados con `hasOnly`, tipos y longitudes máximas.
- Precios, nombres y control de stock se comparan con el catálogo.
- Descenso de stock vinculado mediante `getAfter` a un pedido y
  `stockCommits` del mismo commit.
- Reintento del mismo pedido, precio manipulado, stock negativo, aumento o
  descenso aislado rechazados en el emulador.
- La clave determinista de reserva impide duplicar mesa, fecha y hora.

Esta es una configuración de prototipo. Debe revisarse de nuevo al introducir
autenticación, roles administrativos, cancelaciones o un backend.
