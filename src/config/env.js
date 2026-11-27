/**
 * @file Configuración centralizada de la aplicación.
 * Lee las variables de entorno (archivo .env) y las expone como un objeto inmutable.
 * Ningún otro archivo debe leer `process.env` directamente.
 */
'use strict';

require('dotenv').config({ quiet: true });

const entorno = process.env.NODE_ENV || 'development';
const esProduccion = entorno === 'production';
const esPruebas = entorno === 'test';

/**
 * Convierte una variable de entorno en número entero.
 * @param {string|undefined} valor - Texto leído del entorno.
 * @param {number} porDefecto - Valor a usar si el texto no es un número válido.
 * @returns {number} El número resultante.
 */
function aEntero(valor, porDefecto) {
  const numero = Number.parseInt(valor, 10);
  return Number.isNaN(numero) ? porDefecto : numero;
}

if (esProduccion && !process.env.JWT_SECRET) {
  throw new Error('Falta JWT_SECRET: es obligatorio en producción.');
}

const config = Object.freeze({
  entorno,
  esProduccion,
  esPruebas,
  puerto: aEntero(process.env.PORT, 3000),
  jwt: Object.freeze({
    secreto: process.env.JWT_SECRET || 'clave-solo-para-desarrollo',
    expiracion: process.env.JWT_EXPIRES_IN || '8h',
  }),
  // En pruebas se usa un costo bajo para que bcrypt no haga lentos los tests.
  costoBcrypt: esPruebas ? 4 : 10,
  cors: process.env.CORS_ORIGIN || 'http://localhost:3000',
  limiteSolicitudes: Object.freeze({
    ventanaMs: 15 * 60 * 1000,
    maximo: esPruebas ? 100000 : 300,
    maximoLogin: esPruebas ? 100000 : 20,
  }),
  baseDatos: Object.freeze({
    dialecto: esPruebas ? process.env.DB_DIALECT || 'sqlite' : process.env.DB_DIALECT || 'mysql',
    host: process.env.DB_HOST || 'localhost',
    puerto: aEntero(process.env.DB_PORT, 3306),
    nombre: process.env.DB_NAME || 'satinga_conecta',
    usuario: process.env.DB_USER || 'root',
    clave: process.env.DB_PASSWORD || '',
    sincronizarAlArrancar: process.env.DB_AUTO_SYNC === 'true',
  }),
});

module.exports = config;
