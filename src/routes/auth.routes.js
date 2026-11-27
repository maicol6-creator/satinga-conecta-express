/**
 * @file Rutas de autenticación (/api/auth).
 */
'use strict';

const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config/env');
const controlador = require('../controllers/auth.controller');
const { autenticar } = require('../middlewares/autenticacion');
const { reglasRegistro, reglasLogin, revisarResultado } = require('../middlewares/validacion');

const router = Router();

// Límite más estricto en el login para frenar intentos de adivinar contraseñas.
const limitarLogin = rateLimit({
  windowMs: config.limiteSolicitudes.ventanaMs,
  limit: config.limiteSolicitudes.maximoLogin,
  message: { ok: false, mensaje: 'Demasiados intentos. Espera unos minutos.' },
});

router.post('/registro', reglasRegistro, revisarResultado, controlador.registro);
router.post('/login', limitarLogin, reglasLogin, revisarResultado, controlador.login);
router.get('/perfil', autenticar, controlador.perfil);

module.exports = router;
