/**
 * @file Error controlado de la aplicación.
 * Permite lanzar errores con código HTTP y mensaje legible para el ciudadano.
 */
'use strict';

/** Error con código de estado HTTP y detalles opcionales (por ejemplo, errores por campo). */
class AppError extends Error {
  /**
   * Crea un error controlado con su código HTTP.
   * @param {number} codigoHttp - Código de estado HTTP (400, 401, 403, 404, 409...).
   * @param {string} mensaje - Mensaje que verá el cliente.
   * @param {object[]} [detalles] - Lista opcional de errores por campo.
   */
  constructor(codigoHttp, mensaje, detalles) {
    super(mensaje);
    this.name = 'AppError';
    this.codigoHttp = codigoHttp;
    this.detalles = detalles;
  }
}

module.exports = AppError;
