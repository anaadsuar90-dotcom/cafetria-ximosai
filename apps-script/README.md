# Conexión con Google Sheets

Esta carpeta contiene el pequeño backend gratuito que conecta la aplicación con
la hoja `Gestión Cafetería XIMOSAI`.

## Publicación inicial

1. Abre la hoja nativa de Google Sheets.
2. Entra en **Extensiones → Apps Script**.
3. Sustituye el contenido de `Code.gs` por el archivo `Code.gs` de esta carpeta.
4. En la configuración del proyecto, comprueba que la zona horaria sea
   `Europe/Madrid`.
5. Pulsa **Implementar → Nueva implementación → Aplicación web**.
6. Selecciona **Ejecutar como: Yo** y **Acceso: Cualquier persona**.
7. Copia la URL terminada en `/exec` y guárdala en Vercel como
   `VITE_SHEETS_API_URL`.

La hoja permanece privada. La aplicación web solo accede a las operaciones
expuestas por Apps Script.
