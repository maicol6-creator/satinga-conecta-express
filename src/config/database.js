/**
 * @file Conexión a la base de datos con Sequelize (ORM).
 * Producción/desarrollo: MySQL o MariaDB (XAMPP). Pruebas: SQLite en memoria.
 */
'use strict';

const { Sequelize } = require('sequelize');
const config = require('./env');

const { baseDatos } = config;

/**
 * Instancia única de Sequelize compartida por todos los modelos.
 * @type {import('sequelize').Sequelize}
 */
const sequelize =
  baseDatos.dialecto === 'sqlite'
    ? new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
    : new Sequelize(baseDatos.nombre, baseDatos.usuario, baseDatos.clave, {
        host: baseDatos.host,
        port: baseDatos.puerto,
        dialect: baseDatos.dialecto,
        logging: false,
        define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
        pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
      });

module.exports = sequelize;
