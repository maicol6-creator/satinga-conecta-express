/**
 * @file Controlador del módulo PQRS: traduce HTTP a llamadas del servicio.
 */
'use strict';

const pqrsService = require('../services/pqrs.service');

/**
 * POST /api/pqrs - Radica una nueva PQRS.
 * @param {import('express').Request} req - Petición con tipo, asunto, descripcion y barrio.
 * @param {import('express').Response} res - Respuesta 201 con la PQRS radicada.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function crear(req, res) {
  const { tipo, asunto, descripcion, barrio } = req.body;
  const pqrs = await pqrsService.crear(req.usuario, { tipo, asunto, descripcion, barrio });
  res.status(201).json({ ok: true, datos: pqrs });
}

/**
 * GET /api/pqrs - Lista paginada con filtros (?estado=&tipo=&q=&pagina=&limite=).
 * @param {import('express').Request} req - Petición con los filtros en la URL.
 * @param {import('express').Response} res - Respuesta 200 con datos y paginación.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function listar(req, res) {
  const resultado = await pqrsService.listar(req.usuario, req.query);
  res.json({ ok: true, ...resultado });
}

/**
 * GET /api/pqrs/resumen - Conteo de PQRS por estado.
 * @param {import('express').Request} req - Petición autenticada.
 * @param {import('express').Response} res - Respuesta 200 con el resumen.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function resumen(req, res) {
  res.json({ ok: true, datos: await pqrsService.resumen(req.usuario) });
}

/**
 * GET /api/pqrs/:radicado - Detalle de una PQRS.
 * @param {import('express').Request} req - Petición con el radicado en la URL.
 * @param {import('express').Response} res - Respuesta 200 con la PQRS.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function obtener(req, res) {
  res.json({ ok: true, datos: await pqrsService.obtener(req.usuario, req.params.radicado) });
}

/**
 * GET /api/consulta/:radicado - Consulta pública del estado (sin sesión).
 * @param {import('express').Request} req - Petición con el radicado en la URL.
 * @param {import('express').Response} res - Respuesta 200 con el estado resumido.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function consultaPublica(req, res) {
  res.json({ ok: true, datos: await pqrsService.consultaPublica(req.params.radicado) });
}

/**
 * PATCH /api/pqrs/:radicado/respuesta - El funcionario responde y cambia el estado.
 * @param {import('express').Request} req - Petición con radicado, respuesta y estado.
 * @param {import('express').Response} res - Respuesta 200 con la PQRS actualizada.
 * @returns {Promise<void>} Promesa resuelta al responder.
 */
async function responder(req, res) {
  const { respuesta, estado } = req.body;
  const pqrs = await pqrsService.responder(req.usuario, req.params.radicado, { respuesta, estado });
  res.json({ ok: true, datos: pqrs });
}

module.exports = { crear, listar, resumen, obtener, consultaPublica, responder };
