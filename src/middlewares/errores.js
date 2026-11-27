/**
 * @file Manejo centralizado de errores y rutas inexistentes (siempre en formato JSON).
 */
'use strict';

const AppError = require('../utils/app-error');
const config = require('../config/env');

/**
 * Responde 404 a cualquier ruta de la API que no exista.
 * @param {import('express').Request} req - Petición.
 * @param {import('express').Response} _res - Respuesta (no se usa).
 * @param {import('express').NextFunction} next - Siguiente middleware.
 * @returns {void}
 */
function rutaNoEncontrada(req, _res, next) {
  next(new AppError(404, `La ruta ${req.method} ${req.originalUrl} no existe.`));
}

/**
 * Último middleware: convierte cualquier error en una respuesta JSON uniforme.
 * Los errores inesperados se registran en el servidor y no exponen detalles al cliente.
 * @param {Error} error - Error lanzado en cualquier punto del flujo.
 * @param {import('express').Request} _req - Petición (no se usa).
 * @param {import('express').Response} res - Respuesta.
 * @param {import('express').NextFunction} _next - Requerido por Express para reconocer este middleware.
 * @returns {void}
 */
function manejarErrores(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res
      .status(error.codigoHttp)
      .json({ ok: false, mensaje: error.message, detalles: error.detalles });
  }
  if (error.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ ok: false, mensaje: 'El cuerpo de la petición no es JSON válido.' });
  }
  if (!config.esPruebas) {
    console.error('[error no controlado]', error);
  }
  return res
    .status(500)
    .json({ ok: false, mensaje: 'Ocurrió un error interno. Intenta más tarde.' });
}

module.exports = { rutaNoEncontrada, manejarErrores };
