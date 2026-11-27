/**
 * @file Middlewares de autenticación (JWT) y autorización por rol.
 */
'use strict';

const { usuarioDesdeToken } = require('../services/auth.service');
const AppError = require('../utils/app-error');

/**
 * Exige un token válido en la cabecera "Authorization: Bearer <token>".
 * Si es correcto, deja el usuario en `req.usuario`.
 * @param {import('express').Request} req - Petición.
 * @param {import('express').Response} _res - Respuesta (no se usa).
 * @param {import('express').NextFunction} next - Siguiente middleware.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function autenticar(req, _res, next) {
  const cabecera = req.get('Authorization') || '';
  const [esquema, token] = cabecera.split(' ');
  if (esquema !== 'Bearer' || !token) {
    throw new AppError(401, 'Debes iniciar sesión para continuar.');
  }
  req.usuario = await usuarioDesdeToken(token);
  next();
}

/**
 * Crea un middleware que solo deja pasar a los roles indicados.
 * @param {...string} rolesPermitidos - Roles autorizados (ver utils/catalogos).
 * @returns {import('express').RequestHandler} Middleware de autorización.
 */
function permitirRoles(...rolesPermitidos) {
  return (req, _res, next) => {
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      throw new AppError(403, 'No tienes permiso para esta acción.');
    }
    next();
  };
}

module.exports = { autenticar, permitirRoles };
