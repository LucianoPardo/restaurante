# Restaurante — Frontend (React)

Interfaz del proyecto, migrada desde las plantillas Jinja de Flask a React + TypeScript (Vite).

- Qué hace el sistema, los roles y las capturas de pantalla: [README principal](../README.md)
- La API que usa: [backend](../backend/README.md)

## Requisitos

- **Node.js 22.22 o superior dentro de la 22.x, o 24 o superior.** Lo exige React Router 8, y está en el campo `engines` del `package.json`.
- **El backend funcionando** (ver [backend/README.md](../backend/README.md)). Sin él, la web carga pero no puede iniciar sesión ni mostrar datos.

## Instalación y arranque

Todos los comandos se ejecutan en esta carpeta (`frontend/`).

```sh
npm install
npm run dev
```

Abre http://localhost:5173.

Con el backend en su dirección por defecto (`http://localhost:3000`) no hace falta configurar nada más.

## Variables de entorno

| Variable | Por defecto | Para qué sirve |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000` | Dirección del backend |

Para cambiarla, copia [`.env.example`](.env.example) como `.env.local` y edita el valor:

```sh
cp .env.example .env.local        # en Windows (cmd): copy .env.example .env.local
```

- **Vite lee la variable al arrancar y al compilar.** Después de cambiarla, reinicia `npm run dev` o vuelve a ejecutar `npm run build`.
- **`.env.local` no se sube a git.**
- **CORS:** si la web corre en otra dirección o puerto que no sea `http://localhost:5173`, agrégala en `CORS_ORIGIN` del `.env` del backend. Si no, el navegador bloquea las peticiones. Por ejemplo, `npm run preview` usa el puerto 4173.

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en http://localhost:5173, que se recarga al guardar |
| `npm run build` | Comprueba los tipos (`tsc`) y genera la versión final en `dist/` |
| `npm run preview` | Sirve la versión de `dist/` para probarla, en http://localhost:4173 |
| `npm run lint` | Revisa el código con oxlint |

## Comunicación con el backend

El frontend usa **solo GraphQL**: todas las pantallas envían sus consultas a `POST /graphql` del backend.

- **Todas las peticiones pasan por `gql()`**, en [src/api/client.ts](src/api/client.ts). Esa función agrega el token de la sesión (`Authorization: Bearer ...`) y convierte los errores del backend en mensajes para mostrar.
- **Cada página define arriba sus consultas** (`query`) y cambios (`mutation`), y pide solo los campos que muestra.
- **Si el token venció**, `gql()` cierra la sesión y vuelve al login.

El backend también tiene rutas **REST** con la misma funcionalidad, pero este frontend no las usa. Sirven para probar la API con otras herramientas.
Para probar las mismas consultas GraphQL en el navegador, ver [backend/GRAPHQL.md](../backend/GRAPHQL.md).

## Estructura

```
src/
  main.tsx            Punto de entrada: carga los estilos y monta <App />
  App.tsx             Todas las rutas (equivale a los @app.route de Flask)
  api/                gql(): envía consultas GraphQL con el token; y los tipos de datos
  auth/               Sesión, login/logout y protección de rutas por rol
  hooks/              useFlash (mensajes tipo flash()) y usePageTitle
  components/         Piezas reutilizables: mensajes, formulario de reserva, campo de contraseña
  layouts/            ClientLayout (antes layout_client.html)
  pages/auth/         Login y registro
  pages/client/       Inicio, menú, categorías, perfil y reservas
  pages/admin/        Panel, empleados, insumos, ventas y reservas
  data/menu.ts        Los platos del menú (antes estaban escritos en cada plantilla)
  styles/             admin.css (antes style.css), client.css (antes style_users.css) y lo nuevo
public/img/           Las imágenes del proyecto Flask
```

## De Flask a React

| Flask (plantilla)               | React (página)                          | Ruta                          |
| ------------------------------- | --------------------------------------- | ----------------------------- |
| `login.html`                    | `pages/auth/LoginPage.tsx`              | `/login`                      |
| `register.html`                 | `pages/auth/RegisterPage.tsx`           | `/register`                   |
| `users/home.html`               | `pages/client/HomePage.tsx`             | `/`                           |
| `users/menu.html`               | `pages/client/MenuPage.tsx`             | `/menu`                       |
| `users/platos.html` y similares | `pages/client/CategoryPage.tsx`         | `/platos`, `/bebidas`, ...    |
| `users/perfil_user.html`        | `pages/client/ProfilePage.tsx`          | `/perfil`                     |
| `users/update.html`             | `pages/client/EditProfilePage.tsx`      | `/perfil/editar`              |
| `users/reservas.html`           | `pages/client/ReservationsPage.tsx`     | `/reservas`                   |
| `employees/main.html`           | `pages/admin/DashboardPage.tsx`         | `/admin`                      |
| `employees/employees.html`      | `pages/admin/EmployeesPage.tsx`         | `/admin/empleados`            |
| `employees/create_employee.html`| `pages/admin/CreateEmployeePage.tsx`    | `/admin/empleados/nuevo`      |
| `employees/edit_employee.html`  | `pages/admin/EditEmployeePage.tsx`      | `/admin/empleados/:id/editar` |
| `supplies/get_supplies.html`    | `pages/admin/SuppliesPage.tsx`          | `/admin/insumos`              |
| `supplies/create_supplies.html` | `pages/admin/CreateSupplyPage.tsx`      | `/admin/insumos/nuevo`        |
| `supplies/update_supplies.html` | `pages/admin/EditSupplyPage.tsx`        | `/admin/insumos/:id/editar`   |
| `charts/charts.html`            | `pages/admin/SalesPage.tsx`             | `/admin/ventas`               |
| (no existía)                    | `pages/admin/AllReservationsPage.tsx`   | `/admin/reservas`             |

## Quién ve qué

| Rol | Pantallas | Página al entrar |
| --- | --- | --- |
| cliente | Inicio, menú, perfil y sus reservas | `/` |
| empleado | Panel con la lista de reservas | `/admin` |
| admin | Todo el panel: empleados, insumos, ventas y reservas | `/admin` |

Si alguien abre una ruta que no le corresponde, se le redirige a la suya (`src/auth/RouteGuards.tsx`).
La protección real está en el backend (guards de Nest); el frontend solo decide qué pantallas mostrar.
Qué puede hacer cada rol en detalle: [Roles del sistema](../README.md#roles-del-sistema).
