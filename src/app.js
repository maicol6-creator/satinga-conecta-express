/**
 * @file Creación de la aplicación Express (sin abrir el puerto, para poder probarla).
 * Orden: seguridad -> lectura del cuerpo -> API -> archivos estáticos -> errores.
 */
'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const rutas = require('./routes');
const { rutaNoEncontrada, manejarErrores } = require('./middlewares/errores');

/**
 * Construye y configura la aplicación Express.
 * @returns {import('express').Express} Aplicación lista para escuchar o para supertest.
 */
function crearApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      // upgradeInsecureRequests rompe los estilos al usar http://localhost, se desactiva.
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use(cors({ origin: config.cors }));
  app.use(express.json({ limit: '100kb' }));
  app.use(
    '/api',
    rateLimit({
      windowMs: config.limiteSolicitudes.ventanaMs,
      limit: config.limiteSolicitudes.maximo,
      message: { ok: false, mensaje: 'Demasiadas solicitudes. Intenta más tarde.' },
    }),
  );

  app.use('/api', rutas);
  app.use('/api', rutaNoEncontrada);

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(manejarErrores);
  return app;
}

module.exports = { crearApp };
