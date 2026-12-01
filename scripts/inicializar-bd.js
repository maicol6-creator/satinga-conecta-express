/**
 * @file Crea la base de datos (si no existe), las tablas y los datos de demostración.
 * Uso: `npm run db:init`. Requiere que MySQL/MariaDB (XAMPP) esté encendido.
 */
'use strict';

const mysql = require('mysql2/promise');
const config = require('../src/config/env');
const { sequelize } = require('../src/models');
const { sembrarDatosDemo } = require('./datos-demo');

/**
 * Recrea la base de datos vacía con la codificación correcta (solo para MySQL/MariaDB).
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function crearBaseDeDatos() {
  const { host, puerto, usuario, clave, nombre } = config.baseDatos;
  const conexion = await mysql.createConnection({
    host,
    port: puerto,
    user: usuario,
    password: clave,
  });
  // Se elimina la base del proyecto para empezar limpio y evitar choques con esquemas anteriores
  await conexion.query(`DROP DATABASE IF EXISTS \`${nombre}\``);
  await conexion.query(
    `CREATE DATABASE IF NOT EXISTS \`${nombre}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await conexion.end();
}

/**
 * Ejecuta la inicialización completa.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function main() {
  if (config.baseDatos.dialecto !== 'sqlite') {
    await crearBaseDeDatos();
  }
  await sequelize.sync();
  const sembrado = await sembrarDatosDemo();
  console.info(
    sembrado
      ? 'Base de datos lista con datos de demostración (tablas recreadas).'
      : 'Base de datos lista.',
  );
  await sequelize.close();
}

main().catch((error) => {
  console.error('Error al inicializar la base de datos:', error.message);
  process.exit(1);
});