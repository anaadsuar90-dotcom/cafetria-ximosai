# Conector de Google Sheets

La web nunca llama a Google Sheets directamente. Vercel recibe las peticiones
en `/api/catalog` y `/api/orders` y las reenvía a este Apps Script usando un
secreto que solo existe en los dos backends.

Propiedades de script requeridas:

- `SPREADSHEET_ID`: identificador de la hoja de operaciones.
- `SHARED_SECRET`: secreto aleatorio compartido con Vercel.

Despliega `Code.gs` como aplicación web, ejecutada por el propietario y con
acceso para cualquier usuario. El endpoint sigue protegido por `SHARED_SECRET`;
no publiques ese valor ni lo añadas al código del navegador.

Variables requeridas en Vercel (Production, Preview y Development):

- `GOOGLE_APPS_SCRIPT_URL`
- `GOOGLE_APPS_SCRIPT_SECRET`
