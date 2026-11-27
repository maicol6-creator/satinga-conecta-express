/**
 * @file Utilidades del número de radicado (formato PQ-AAAA-0001).
 */
'use strict';

const FORMATO_RADICADO = /^PQ-\d{4}-\d{4,}$/;

/**
 * Construye el número de radicado de una PQRS.
 * @param {number} anio - Año de radicación (por ejemplo, 2026).
 * @param {number} id - Identificador numérico de la PQRS.
 * @returns {string} Radicado con el formato PQ-AAAA-0001.
 */
function construirRadicado(anio, id) {
  return `PQ-${anio}-${String(id).padStart(4, '0')}`;
}

/**
 * Indica si un texto tiene la forma de un radicado válido.
 * @param {string} texto - Texto a comprobar.
 * @returns {boolean} true si cumple el formato PQ-AAAA-0001.
 */
function esRadicadoValido(texto) {
  return typeof texto === 'string' && FORMATO_RADICADO.test(texto);
}

module.exports = { construirRadicado, esRadicadoValido };
