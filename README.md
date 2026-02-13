# VentasCRM

Aplicación CRM en frontend estático con soporte de backend ligero en Node/Express.

## Estructura

- `index.html`: markup principal de la aplicación.
- `styles.css`: estilos de la UI.
- `app.js`: lógica de frontend (login, ventas, clientes, reportes, administración).
- `server.js`: backend básico con API REST para persistir estado.
- `data.json`: almacenamiento de estado del backend.

## Ejecutar frontend (solo demo local)

Abre `index.html` directamente en el navegador.

## Ejecutar con backend

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar servidor:
   ```bash
   npm start
   ```
3. Abrir en navegador:
   - `http://localhost:3000`

## API disponible

- `GET /api/health`
- `GET /api/state`
- `PUT /api/state`
- `POST /api/login`

> Nota: si el backend no está disponible, el frontend usa `localStorage` como fallback.
