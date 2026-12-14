# Backend del restaurante (NestJS)

API del proyecto: **REST** y **GraphQL** sobre MySQL, con TypeORM y autenticación JWT.

- Puesta en marcha completa (base de datos, backend y frontend): [README principal](../README.md)
- Cómo usar y probar GraphQL: [GRAPHQL.md](GRAPHQL.md)

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run start:dev` | Arranca en desarrollo y se reinicia al guardar cambios |
| `npm run build` y `npm run start:prod` | Compila a `dist/` y arranca esa versión |
| `npm test` | Tests unitarios (no necesitan base de datos) |
| `npm run test:e2e` | Tests de punta a punta: arrancan la app completa contra la base del `.env` |
| `npm run lint` | ESLint + Prettier (corrige solo el formato) |

## Variables de entorno (`.env`)

Copia `.env_example` como `.env`. Si falta alguna obligatoria, el backend no arranca y dice cuál.

| Variable | Obligatoria | Para qué sirve |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Sí (`DB_PASSWORD` puede ir vacía) | Conexión a MySQL |
| `JWT_SECRET` | Sí | Clave con la que se firman los tokens. Usa un texto largo y aleatorio |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | No | Si no hay ningún admin, se crea uno con estos datos al arrancar |
| `NODE_ENV` | No | `production` en el servidor real: las tablas no se modifican solas y no hay GraphiQL |
| `PORT` | No | Puerto del backend (por defecto `3000`) |
| `CORS_ORIGIN` | No | Desde dónde se puede usar la API; varias direcciones separadas por comas (por defecto `http://localhost:5173`) |
| `APP_TIMEZONE` | No | Zona horaria del restaurante para saber qué día es "hoy" en las reservas, ej. `America/Argentina/Buenos_Aires` (por defecto, la del servidor) |

## Seguridad

- **Todas las rutas piden iniciar sesión**, salvo las marcadas con `@Public()` (login y registro). Lo hace el `AuthGuard`, que es global.
- **El token JWT dura 1 día y solo guarda el id del usuario.** El rol se lee de la base de datos en cada petición: si un admin cambia el rol de un empleado o lo elimina, se aplica al instante.
- **`@Roles(...)`** limita una ruta a ciertos roles (`RolesGuard`).
- **El login acepta como máximo 10 intentos por minuto** desde la misma IP.
- **Para cambiar el email o la contraseña** desde "mi perfil" hay que escribir la contraseña actual.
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
```

Cada módulo tiene un `service` con la lógica, y la exponen dos "puertas": un `controller` (REST) y un `resolver` (GraphQL). Los DTOs validan los datos de entrada en los dos casos.

## Tests

Los tests unitarios (`*.spec.ts`) prueban los services y el `AuthGuard` con un repositorio falso, así que no necesitan MySQL.

`@nestjs/typeorm`, `@nestjs/config` y `@nestjs/jwt` solo vienen como módulos ESM, y Jest no los puede cargar en Node anterior a la 24.9. Por eso la configuración de Jest (en `package.json`) los convierte con `@swc/jest`, y el resto del código se compila con `ts-jest`.
