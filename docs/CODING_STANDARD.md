# Estándar de codificación – Satinga Conecta (Node.js / Express / Sequelize)

Se aplica en todo el proyecto y se **verifica automáticamente** con `npm run lint` (ESLint) y `npm run format:check` (Prettier).

| Tema                  | Regla                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Archivos              | `kebab-case` con sufijo de capa: `pqrs.service.js`, `auth.controller.js`, `pqrs.routes.js`, `usuario.model.js`                 |
| Variables y funciones | `camelCase` (`crearApp`, `consultaPublica`)                                                                                    |
| Clases y modelos      | `PascalCase` (`AppError`, `Usuario`, `Pqrs`)                                                                                   |
| Constantes            | `MAYUSCULAS_CON_GUION_BAJO` (`LIMITE_MAXIMO`, `ROLES`)                                                                         |
| Tablas y columnas SQL | `snake_case` en plural para tablas (`usuarios`, `pqrs`, `created_at`)                                                          |
| Formato               | 2 espacios, comillas simples, punto y coma, líneas de máx. 100 caracteres (Prettier + `.editorconfig`)                         |
| Calidad               | `const`/`let` (nunca `var`), `===`, llaves siempre, sin variables sin usar, sin `console.log`                                  |
| Comentarios           | Cada archivo inicia con `@file`; **toda función y clase lleva JSDoc** con descripción, `@param` y `@returns` (lo exige ESLint) |
| Capas                 | `routes` → `controllers` (solo HTTP) → `services` (reglas del negocio) → `models` (base de datos)                              |
| Errores               | Se lanza `AppError(codigoHttp, mensaje)`; un único middleware responde en JSON                                                 |
| Seguridad             | Validar en el servidor, claves con bcrypt, JWT, consultas por ORM (sin SQL concatenado), `helmet`, CORS y límite de peticiones |
| Configuración         | Solo en `src/config/env.js`; secretos en `.env` (nunca en Git)                                                                 |
| Pruebas               | Cada módulo tiene pruebas de integración (Jest + Supertest)                                                                    |
