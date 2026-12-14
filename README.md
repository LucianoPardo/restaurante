# Restaurante

Web de gestión de un restaurante, creada como proyecto final académico.
Es la migración de una primera versión hecha en Flask a **NestJS + React**.

**Desarrollado por:** Luciano Pardo

## Qué hace

- **Clientes:** se registran, ven el menú, editan su perfil y reservan mesa.
- **Empleados:** ven todas las reservas del restaurante.
- **Administrador:** gestiona empleados, el inventario de insumos y las ventas, con un gráfico de ventas por mes.

El detalle de cada rol está en [Roles del sistema](#roles-del-sistema).

## Capturas de pantalla

Las capturas están hechas con datos de prueba.

### Cliente

| Inicio de sesión | Inicio, con el formulario de reserva |
| --- | --- |
| ![Pantalla de inicio de sesión](docs/capturas/login.jpg) | ![Página de inicio del cliente](docs/capturas/cliente-inicio.jpg) |
| **Menú** | **Mis reservas** |
| ![Menú por categorías](docs/capturas/cliente-menu.jpg) | ![Reservas del cliente, con el botón Cancelar](docs/capturas/cliente-reservas.jpg) |

### Empleado

| Panel (solo reservas) | Todas las reservas |
| --- | --- |
| ![Panel del empleado](docs/capturas/empleado-panel.jpg) | ![Lista de reservas con los datos de cada cliente](docs/capturas/personal-reservas.jpg) |

### Administrador

| Panel | Empleados |
| --- | --- |
| ![Panel del administrador](docs/capturas/admin-panel.jpg) | ![Lista de empleados](docs/capturas/admin-empleados.jpg) |
| **Inventario** | **Ventas** |
| ![Inventario de insumos con filtro por categoría](docs/capturas/admin-inventario.jpg) | ![Gráfico de ventas por mes y registro de ventas](docs/capturas/admin-ventas.jpg) |

## Cómo funciona

El proyecto tiene dos partes independientes, cada una con su propio `package.json`:

| Parte | Carpeta | Tecnologías | Dirección en desarrollo |
| --- | --- | --- | --- |
| Backend (API) | [`backend/`](backend/README.md) | NestJS, TypeORM, MySQL, GraphQL (Apollo) y REST, JWT, bcrypt, class-validator | http://localhost:3000 |
| Frontend (web) | [`frontend/`](frontend/README.md) | React, TypeScript, Vite, React Router, Chart.js | http://localhost:5173 |

```
 Navegador ── React (frontend)
     │
     │  POST /graphql            con el token: Authorization: Bearer <token>
     ▼
 NestJS (backend)
     ├─ AuthGuard ........ comprueba el token y lee el rol del usuario en la base de datos
     ├─ RolesGuard ....... comprueba que ese rol pueda usar la operación
     ├─ Resolver (GraphQL) o Controller (REST) ... valida los datos recibidos (DTOs)
     └─ Service .......... aplica las reglas (p. ej. máximo 3 reservas activas)
     │
     │  TypeORM
     ▼
 MySQL
```

Así funciona una sesión, de principio a fin:

1. **Inicio de sesión:** el usuario escribe su email y contraseña. El backend los comprueba (la contraseña está guardada cifrada con bcrypt) y devuelve un **token JWT** que dura 1 día.
2. **Guardado del token:** el frontend guarda el token en el navegador (`localStorage`) y lleva al usuario a su página según el rol: el cliente va a `/` y el empleado o el administrador van a `/admin`.
3. **Cada petición:** el frontend envía el token en la cabecera `Authorization`. El backend lee el usuario y su rol **de la base de datos** en cada petición, así que si un administrador cambia el rol de alguien o lo elimina, se aplica al instante.
4. **Respuesta:** si el rol no tiene permiso o los datos no son válidos, el backend responde con un error y el frontend lo muestra en pantalla. Si el token venció, el frontend cierra la sesión y vuelve al login.

La seguridad real está en el backend. El frontend solo decide qué pantallas mostrar a cada rol.

### Comunicación entre frontend y backend: GraphQL y REST

El backend ofrece la misma funcionalidad de dos formas:

- **GraphQL** (`POST /graphql`): es la que usa el frontend, en **todas** sus pantallas. Cada página pide solo los campos que muestra. Todas las peticiones salen de la función `gql()` de [frontend/src/api/client.ts](frontend/src/api/client.ts).
- **REST** (`/auth/login`, `/supplies`, `/reservations`...): el frontend **no** la usa. Sirve para probar la API con Postman o `curl`, o para conectar otro programa.

Las dos formas usan los mismos services, las mismas validaciones y los mismos permisos, así que dan el mismo resultado.
La lista de rutas REST está en [backend/README.md](backend/README.md#api-rest-y-graphql), y las consultas GraphQL, con ejemplos para probarlas, en [backend/GRAPHQL.md](backend/GRAPHQL.md).

## Roles del sistema

| | Cliente | Empleado | Administrador |
| --- | --- | --- | --- |
| **Cómo se crea la cuenta** | Se registra solo, en `/register` | La crea un administrador | El primero se crea solo al arrancar el backend, con los datos del `.env` (ver el paso [2. Backend](#2-backend)). Los demás los crea otro administrador |
| **Página al entrar** | Inicio (`/`) | Panel (`/admin`), solo con "Reservas" | Panel (`/admin`) completo |
| **Qué puede hacer** | Ver el menú, editar su perfil, reservar mesa y cancelar sus reservas | Ver todas las reservas, con el nombre y el email de cada cliente | Todo lo del empleado, más gestionar empleados, inventario y ventas |

**Cliente**

- **Reservas:** de 1 a 10 personas y nunca en una fecha pasada. Puede tener **como máximo 3 reservas activas** (de hoy en adelante). Puede cancelar las que todavía no pasaron; las pasadas quedan como historial.
- **Perfil:** puede cambiar sus datos, su dirección y su teléfono. Para cambiar el email o la contraseña tiene que escribir su contraseña actual.

**Empleado**

- Solo puede consultar las reservas: no puede crearlas, cancelarlas ni modificarlas.

**Administrador**

- **Empleados:** crea, edita y elimina empleados y administradores, y les cambia el rol. No puede eliminar su propia cuenta ni quitarse el rol de administrador, para que el sistema no se quede sin ninguno.
- **Inventario:** crea, edita y elimina insumos (nombre, categoría, cantidad y precio). Puede filtrarlos por categoría: Bebidas, Frutas, Verduras, Lácteos, Carnes, Utensilios, Limpieza y Otros.
- **Ventas:** registra ventas (fecha y monto), las elimina y ve el gráfico de ventas por mes.

Si alguien abre una página que no le corresponde, el frontend lo redirige a la suya, y el backend rechaza la petición de todos modos.

## Requisitos

- **Node.js 22.22 o superior dentro de la 22.x, o 24.11 o superior** (recomendado: Node 24 LTS). Compruébalo con `node -v`.
- **npm**, que viene con Node.
- **MySQL 8 o superior.** Está probado con MySQL 9.7.

Cada parte pide una versión mínima distinta según sus dependencias. Con la versión de arriba funcionan las dos:

| Parte | Node.js | Lo exigen |
| --- | --- | --- |
| Backend | 22.15+ (dentro de la 22.x) o 24.11+ | TypeORM y Apollo Server |
| Frontend | 22.22+ (dentro de la 22.x) o 24+ | React Router 8 |

Node 20 y Node 23 **no** sirven. Las versiones mínimas también están en el campo `engines` de cada `package.json`, así que `npm install` avisa si tu versión no es compatible.

## Puesta en marcha

Hay que levantar las dos partes, cada una en su propia terminal: primero el backend y después el frontend.
Cada carpeta tiene además su propio README con las instrucciones completas: [backend](backend/README.md) y [frontend](frontend/README.md).

### 1. Base de datos

Crea una base de datos vacía en MySQL:

```sql
CREATE DATABASE restaurante_nest;
```

No hace falta crear las tablas: el backend las crea solo al arrancar en modo desarrollo.

### 2. Backend

```sh
cd backend
npm install
```

Copia el archivo de ejemplo de variables de entorno:

```sh
cp .env.example .env        # en Windows (cmd): copy .env.example .env
```

Abre `.env` y completa los datos:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu-clave-de-mysql
DB_NAME=restaurante_nest

ADMIN_EMAIL=admin@restaurante.com
ADMIN_PASSWORD=una-clave-segura

JWT_SECRET=un-texto-largo-y-aleatorio
```

- **`DB_...`:** los datos de conexión a tu MySQL. `DB_PASSWORD` puede quedar vacía si tu usuario no tiene contraseña.
- **`ADMIN_EMAIL` y `ADMIN_PASSWORD`:** con estos datos se crea el primer administrador la primera vez que arranca el backend, si todavía no hay ninguno. Después ya no se usan: puedes cambiar la contraseña desde la web.
- **`JWT_SECRET`:** la clave con la que se firman los tokens. Para generar una aleatoria:

  ```sh
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

Si falta una variable obligatoria, el backend no arranca y dice cuál falta.
Hay más variables opcionales (puerto, CORS, zona horaria y modo producción): están explicadas en [backend/README.md](backend/README.md#variables-de-entorno-env).

Arranca el backend:

```sh
npm run start:dev
```

Cuando aparece `Nest application successfully started`, la API ya responde en http://localhost:3000. En desarrollo también se puede abrir http://localhost:3000/graphql para probar consultas en el navegador; ver [backend/GRAPHQL.md](backend/GRAPHQL.md).

### 3. Frontend

En otra terminal:

```sh
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173 e inicia sesión con el `ADMIN_EMAIL` y la `ADMIN_PASSWORD` del `.env`. Para probar como cliente, crea una cuenta en "Regístrate aquí".

El frontend busca el backend en `http://localhost:3000`. Si lo cambias de dirección o de puerto, mira [frontend/README.md](frontend/README.md#variables-de-entorno).

### Comprobar que todo funciona

| Dónde | Comando | Qué hace |
| --- | --- | --- |
| `backend/` | `npm test` | Tests unitarios. No necesitan base de datos |
| `backend/` | `npm run test:e2e` | Arranca la API completa contra la base del `.env` y prueba el login y una ruta protegida |
| `backend/` y `frontend/` | `npm run lint` | Revisa el código |
| `frontend/` | `npm run build` | Comprueba los tipos y genera la versión final en `dist/` |

## Estructura

```
backend/          API en NestJS: módulos auth, users, supplies, reservations y sales
frontend/         Web en React: páginas, rutas y estilos
docs/capturas/    Capturas de pantalla de este README
```
