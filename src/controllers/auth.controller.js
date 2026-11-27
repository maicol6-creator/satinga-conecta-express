/**
 * @file Controlador de autenticación: traduce peticiones HTTP a llamadas del servicio.
 */
'use strict';

const authService = require('../services/auth.service');

/**
 * POST /api/auth/registro - Crea una cuenta de ciudadano.
 * @param {import('express').Request} req - Petición con nombre, usuario y clave en el cuerpo.
 * @param {import('express').Response} res - Respuesta 201 con el usuario creado.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function registro(req, res) {
  const usuario = await authService.registrar(req.body);
  res.status(201).json({ ok: true, datos: usuario });
}

/**
 * POST /api/auth/login - Inicia sesión y entrega el token JWT.
 * @param {import('express').Request} req - Petición con usuario y clave en el cuerpo.
 * @param {import('express').Response} res - Respuesta 200 con token y usuario.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function login(req, res) {
  const sesion = await authService.iniciarSesion(req.body);
  res.json({ ok: true, datos: sesion });
}

/**
 * GET /api/auth/perfil - Devuelve los datos del usuario autenticado.
 * @param {import('express').Request} req - Petición autenticada (req.usuario).
 * @param {import('express').Response} res - Respuesta 200 con el usuario.
 * @returns {void}
 */
function perfil(req, res) {
  res.json({ ok: true, datos: authService.aPublico(req.usuario) });
}

module.exports = { registro, login, perfil };
