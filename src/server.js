/**
 * @file Punto de entrada: conecta con la base de datos y abre el puerto HTTP.
 * Uso: `npm start` (o `npm run dev` para recargar al guardar).
 */
'use strict';

const config = require('./config/env');
const { sequelize } = require('./models');
const { crearApp } = require('./app');
const { sembrarDatosDemo } = require('../scripts/datos-demo');

/**
 * Arranca el servidor: verifica la base de datos, crea las tablas si se pidió y escucha.
 * @returns {Promise<void>} Promesa resuelta cuando el servidor ya escucha.
 */
async function iniciar() {
  await sequelize.authenticate();
  if (config.baseDatos.sincronizarAlArrancar) {
    await sequelize.sync();
    await sembrarDatosDemo();
  }
  crearApp().listen(config.puerto, () => {
    console.info(`Satinga Conecta listo en http://localhost:${config.puerto}`);
  });
}

iniciar().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error.message);
  process.exit(1);
});
