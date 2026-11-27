# Satinga Conecta – Módulo PQRS (Express + Sequelize)

**Evidencia:** GA7-220501096-AA3-EV01 · _Codificación de módulos del software stand-alone, web y móvil_
**Programa:** ADSI – SENA · **Aprendiz:** Maicol Caicedo · **Proyecto:** Satinga Conecta (Bocas de Satinga, Olaya Herrera, Nariño)

Módulo web de **Peticiones, Quejas, Reclamos y Sugerencias** codificado con el framework **Express** (Node.js) y el ORM **Sequelize** sobre **MySQL/MariaDB**, siguiendo el stack, los casos de uso (radicar, consultar, responder), el diseño y los estilos de las evidencias anteriores.

## Lista de chequeo de la guía

| Criterio                                                 | Dónde se cumple                                                                          |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Aplica un **framework** visto en el componente formativo | Express 5 (rutas, middlewares, errores) + Sequelize 6 (modelos y relaciones)             |
| Código con **comentarios**                               | `@file` en cada archivo y JSDoc en toda función (lo exige ESLint)                        |
| Cumple **estándares de codificación**                    | `docs/CODING_STANDARD.md`; verificado con `npm run lint` y `npm run format:check`        |
| Creado con **herramientas de versionamiento**            | Repositorio Git con commits por etapa (`git log --oneline`); enlace en `REPOSITORIO.txt` |

## Estructura (arquitectura por capas)

```
src/
  config/       env.js (variables de entorno) · database.js (Sequelize)
  models/       usuario.model.js · pqrs.model.js · index.js (relaciones 1:N)
  services/     auth.service.js · pqrs.service.js        <- reglas del negocio
  controllers/  auth.controller.js · pqrs.controller.js  <- traducen HTTP
  routes/       auth.routes.js · pqrs.routes.js · index.js
  middlewares/  autenticacion.js (JWT y roles) · validacion.js · errores.js
  utils/        app-error.js · radicado.js · catalogos.js
public/         interfaz web (HTML/CSS/JS) con los estilos del front-end
scripts/        inicializar-bd.js · datos-demo.js
database/       satinga_pqrs.sql (MySQL/MariaDB: XAMPP, Workbench, phpMyAdmin)
tests/          pruebas Jest + Supertest
```

## API

| Método y ruta                                    | Acceso      | Descripción                                     |
| ------------------------------------------------ | ----------- | ----------------------------------------------- |
| `POST /api/auth/registro`                        | público     | Crea una cuenta de ciudadano                    |
| `POST /api/auth/login`                           | público     | Devuelve token JWT                              |
| `GET /api/auth/perfil`                           | sesión      | Datos del usuario                               |
| `GET /api/consulta/:radicado`                    | público     | Estado de un radicado (sin datos personales)    |
| `POST /api/pqrs`                                 | ciudadano   | Radica una PQRS (devuelve `PQ-2026-0001`)       |
| `GET /api/pqrs?estado=&tipo=&q=&pagina=&limite=` | sesión      | Lista paginada (el ciudadano ve solo las suyas) |
| `GET /api/pqrs/resumen`                          | sesión      | Conteo por estado                               |
| `GET /api/pqrs/:radicado`                        | sesión      | Detalle                                         |
| `PATCH /api/pqrs/:radicado/respuesta`            | funcionario | Responde y cambia el estado                     |

## Cómo ejecutarlo (Windows con XAMPP)

Requisitos: **Node.js 18+** (`node -v`) y **XAMPP** con MySQL encendido.

```bash
npm install                 # instala dependencias
copy .env.example .env      # crea la configuración (ajusta DB_PASSWORD si tu MySQL tiene clave)
npm run db:init             # crea la base satinga_conecta, las tablas y datos de demostración
npm start                   # abre http://localhost:3000
```

Usuarios de demostración: `maicol / Satinga2026` (ciudadano) · `laura / Funcionario2026` (funcionario).
Alternativa: ejecutar `database/satinga_pqrs.sql` en phpMyAdmin o MySQL Workbench y luego `npm start`.

## Calidad y pruebas

```bash
npm run lint            # estándar de codificación y comentarios (ESLint)
npm run format:check    # formato (Prettier)
npm test                # 26 pruebas con SQLite en memoria (no necesita MySQL)
TEST_DB_DIALECT=mysql npm test   # las mismas pruebas contra MySQL/MariaDB real (base satinga_conecta_test)
```

Las pruebas cubren registro y login, permisos por rol (401/403/404), validación (400), paginación y filtros, consulta pública, respuesta del funcionario, protección contra inyección SQL y cabeceras de seguridad.
