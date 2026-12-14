# Backend del restaurante (NestJS)

API del proyecto: **GraphQL** y **REST** sobre MySQL, con TypeORM y autenticación JWT.
La web de [`../frontend`](../frontend/README.md) la usa a través de GraphQL.

- Qué hace el sistema, los roles y las capturas de pantalla: [README principal](../README.md)
- Cómo usar y probar GraphQL: [GRAPHQL.md](GRAPHQL.md)

## Requisitos

- **Node.js 22.15 o superior dentro de la 22.x, o 24.11 o superior.** Node 20 y Node 23 no sirven. Lo exigen TypeORM y Apollo Server, y está en el campo `engines` del `package.json`.
- **MySQL 8 o superior** (probado con MySQL 9.7), con una base de datos creada:

  ```sql
  CREATE DATABASE restaurante_nest;
  ```

## Instalación y arranque

Todos los comandos se ejecutan en esta carpeta (`backend/`).

1. Instala las dependencias:

   ```sh
   npm install
   ```

2. Crea el archivo `.env` a partir del ejemplo y completa los datos (ver [Variables de entorno](#variables-de-entorno-env)):

   ```sh
   cp .env.example .env        # en Windows (cmd): copy .env.example .env
   ```

3. Arranca en modo desarrollo:

   ```sh
   npm run start:dev
   ```

Al arrancar, el backend:

- **Comprueba el `.env`.** Si falta una variable obligatoria o tiene un valor inválido, se detiene y dice cuál es.
- **Crea o actualiza las tablas** en la base de datos.
- **Crea el primer administrador** con `ADMIN_EMAIL` y `ADMIN_PASSWORD`, si todavía no hay ninguno. Lo confirma en la consola con `Admin creado: ...`.

Cuando aparece `Nest application successfully started`, la API responde en http://localhost:3000.
GraphiQL, para probar consultas desde el navegador, está en http://localhost:3000/graphql (solo en desarrollo).

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run start:dev` | Arranca en desarrollo y se reinicia al guardar cambios |
| `npm run build` y `npm run start:prod` | Compila a `dist/` y arranca esa versión (ver [Producción](#producción)) |
| `npm test` | Tests unitarios (no necesitan base de datos) |
| `npm run test:e2e` | Tests de punta a punta: arrancan la app completa contra la base del `.env` |
| `npm run lint` | ESLint + Prettier (corrige solo el formato) |

## Variables de entorno (`.env`)

El archivo [`.env.example`](.env.example) tiene todas las variables. Las opcionales están comentadas con `#`: quítalo para usarlas.
El `.env` tiene contraseñas, así que no se sube a git (está en `.gitignore`).

| Variable | Obligatoria | Para qué sirve |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Sí (`DB_PASSWORD` puede ir vacía) | Conexión a MySQL. Ej.: `localhost`, `3306`, `root`, tu clave y `restaurante_nest` |
| `JWT_SECRET` | Sí | Clave con la que se firman los tokens. Usa un texto largo y aleatorio (abajo hay un comando para generarla) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | No | Si no hay ningún admin, se crea uno con estos datos al arrancar. Sin ellos, nadie podría entrar al panel |
| `NODE_ENV` | No | `production` en el servidor real: las tablas no se modifican solas y no hay GraphiQL |
| `PORT` | No | Puerto del backend (por defecto `3000`) |
| `CORS_ORIGIN` | No | Desde qué direcciones se puede usar la API. Si son varias, sepáralas con comas (por defecto `http://localhost:5173`, la del frontend). Si el frontend corre en otra dirección o puerto, agrégala aquí |
| `APP_TIMEZONE` | No | Zona horaria del restaurante, para saber qué día es "hoy" en las reservas. Ej.: `America/Argentina/Buenos_Aires` (por defecto, la del servidor) |

Para generar un `JWT_SECRET` aleatorio:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Si cambias `JWT_SECRET`, los tokens ya entregados dejan de valer y todos tienen que volver a iniciar sesión.

## API: REST y GraphQL

Cada módulo tiene un `service` con la lógica. Ese service se expone de dos formas:

- un **resolver** para GraphQL, en `POST /graphql`, que es lo que usa el frontend;
- un **controller** para REST, con las rutas de la tabla de abajo, útil para probar con Postman o `curl`.

Las dos formas comparten el service, la validación de datos (DTOs) y los permisos (guards), así que se comportan igual.
Las operaciones de GraphQL, con ejemplos, están en [GRAPHQL.md](GRAPHQL.md).

### Rutas REST

Todas las rutas, salvo las públicas, necesitan la cabecera `Authorization: Bearer <token>`. El token se obtiene en `POST /auth/login`.

| Método y ruta | Quién | Qué hace |
| --- | --- | --- |
| `POST /auth/login` | Público | Inicia sesión y devuelve el token y el usuario. Máximo 10 intentos por minuto |
| `POST /users` | Público | Registro de un cliente |
| `GET /users/me`, `PATCH /users/me` | Con sesión | Ver y editar el perfil propio. Cambiar el email o la contraseña pide `currentPassword` |
| `GET /employees`, `POST /employees` | Admin | Listar y crear empleados o administradores |
| `GET`, `PATCH` y `DELETE /employees/:id` | Admin | Ver, editar o eliminar un empleado |
| `GET /supplies?category=Bebidas` | Admin | Listar insumos, con filtro opcional por categoría |
| `GET /supplies/categories` | Admin | Lista de categorías válidas |
| `POST /supplies`, y `GET`, `PATCH` y `DELETE /supplies/:id` | Admin | Crear, ver, editar y eliminar insumos |
| `POST /reservations` | Cliente | Crear una reserva |
| `GET /reservations/mine` | Cliente | Mis reservas |
| `DELETE /reservations/:id` | Cliente | Cancelar una reserva propia que todavía no pasó |
| `GET /reservations` | Admin, empleado | Todas las reservas, con los datos del cliente |
| `POST /sales`, `GET /sales`, `DELETE /sales/:id` | Admin | Registrar, listar y eliminar ventas |
| `GET /sales/monthly` | Admin | Total de ventas por mes, para el gráfico |

Ejemplo con `curl` (en una terminal bash, como Git Bash):

```sh
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@restaurante.com","password":"tu-clave"}'

curl http://localhost:3000/supplies -H "Authorization: Bearer EL_TOKEN_AQUI"
```

## Seguridad

- **Todas las rutas piden iniciar sesión**, salvo las marcadas con `@Public()` (login y registro). Lo hace el `AuthGuard`, que es global.
- **El token JWT dura 1 día y solo guarda el id del usuario.** El rol se lee de la base de datos en cada petición: si un admin cambia el rol de un empleado o lo elimina, se aplica al instante.
- **`@Roles(...)`** limita una ruta a ciertos roles (`RolesGuard`).
- **El login acepta como máximo 10 intentos por minuto** desde la misma IP.
- **Para cambiar el email o la contraseña** desde "mi perfil" hay que escribir la contraseña actual.
- **Un admin no puede eliminar su propia cuenta ni quitarse el rol**, para que el sistema no se quede sin administradores.
- **Las contraseñas se guardan cifradas con bcrypt** y nunca salen en las respuestas.

## Base de datos

- **En desarrollo**, `synchronize` crea y actualiza las tablas a partir de las entidades.
  **Ojo:** si cambias el **tipo** de una columna, TypeORM la borra y la vuelve a crear, y se pierden sus datos. Haz antes el cambio a mano con `ALTER TABLE ... MODIFY`.
- **En producción** (`NODE_ENV=production`) el esquema no se toca solo.
- **Los importes** (`sale.monto` y `supply.price`) son `DECIMAL(10,2)`: exactos y con 2 decimales.

### Actualizar una base creada con una versión anterior

Antes los importes eran `FLOAT`. Si tu base ya tiene datos, ejecuta esto **antes** de arrancar esta versión del backend; si no, `synchronize` recrea esas columnas y los importes quedan en 0:

```sql
ALTER TABLE sale MODIFY monto DECIMAL(10,2) NOT NULL;
ALTER TABLE supply MODIFY price DECIMAL(10,2) NOT NULL;
```

## Producción

```sh
npm run build
npm run start:prod
```

Con `NODE_ENV=production` en el `.env`:

- **Las tablas no se crean solas.** Antes de la primera vez, arranca el backend en desarrollo contra esa misma base para que se creen.
- **GraphiQL se desactiva**, pero `POST /graphql` sigue funcionando para el frontend.
- **Pon en `CORS_ORIGIN` la dirección real del frontend**, por ejemplo `https://mi-restaurante.com`.

## Estructura

```
src/
  auth/           login, token JWT, guards (AuthGuard, RolesGuard, límite de intentos) y decoradores
  users/          registro, "mi perfil" y gestión de empleados
  supplies/       inventario de insumos
  reservations/   reservas de los clientes
  sales/          ventas y resumen mensual para el gráfico
  common/         piezas compartidas (importes, fecha de hoy, respuesta { message })
  config/         validación del .env
  types/          tipos extra para Express (request.user)
  schema.gql      esquema de GraphQL, generado solo al arrancar
test/             test de punta a punta (e2e)
```

Los módulos de datos (`users`, `supplies`, `reservations` y `sales`) siguen el mismo patrón: `entities/` (tablas), `dto/` (datos de entrada y su validación), `*.service.ts` (lógica), `*.controller.ts` (REST) y `*.resolver.ts` (GraphQL).

## Tests

Los tests unitarios (`*.spec.ts`) prueban los services y el `AuthGuard` con un repositorio falso, así que no necesitan MySQL.

`@nestjs/typeorm`, `@nestjs/config` y `@nestjs/jwt` solo vienen como módulos ESM, y Jest no los puede cargar en Node anterior a la 24.9. Por eso la configuración de Jest (en `package.json`) los convierte con `@swc/jest`, y el resto del código se compila con `ts-jest`.
