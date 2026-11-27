/**
 * @file Pruebas unitarias de las utilidades (no usan base de datos).
 */
'use strict';

const { construirRadicado, esRadicadoValido } = require('../src/utils/radicado');
const AppError = require('../src/utils/app-error');

describe('radicado', () => {
  test('construye el formato PQ-AAAA-0001', () => {
    expect(construirRadicado(2026, 1)).toBe('PQ-2026-0001');
    expect(construirRadicado(2026, 123)).toBe('PQ-2026-0123');
    expect(construirRadicado(2026, 12345)).toBe('PQ-2026-12345');
  });

  test('valida el formato del radicado', () => {
    expect(esRadicadoValido('PQ-2026-0001')).toBe(true);
    expect(esRadicadoValido('pq-2026-0001')).toBe(false);
    expect(esRadicadoValido('PQ-26-1')).toBe(false);
    expect(esRadicadoValido(null)).toBe(false);
  });
});

describe('AppError', () => {
  test('guarda el código HTTP y los detalles', () => {
    const error = new AppError(400, 'Mal', [{ campo: 'x', mensaje: 'y' }]);
    expect(error).toBeInstanceOf(Error);
    expect(error.codigoHttp).toBe(400);
    expect(error.detalles).toHaveLength(1);
  });
});
