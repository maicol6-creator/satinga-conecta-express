/**
 * @file Lógica de negocio del módulo PQRS: radicar, consultar, listar y responder.
 * Los controladores solo traducen HTTP; las reglas del negocio viven aquí.
 */
'use strict';

const { randomBytes } = require('node:crypto');
const { Op, fn, col } = require('sequelize');
const { sequelize, Pqrs, Usuario } = require('../models');
const AppError = require('../utils/app-error');
const { construirRadicado } = require('../utils/radicado');
const { ROLES, ESTADOS_PQRS } = require('../utils/catalogos');

const LIMITE_MAXIMO = 50;
const DATOS_FUNCIONARIO = { model: Usuario, as: 'funcionario', attributes: ['nombre'] };
const DATOS_CIUDADANO = { model: Usuario, as: 'ciudadano', attributes: ['nombre', 'usuario'] };

/**
 * Indica si el usuario es personal de la Alcaldía (puede gestionar todas las PQRS).
 * @param {{rol:string}} usuario - Usuario autenticado.
 * @returns {boolean} true si es funcionario o administrador.
 */
function esPersonal(usuario) {
  return usuario.rol === ROLES.FUNCIONARIO || usuario.rol === ROLES.ADMINISTRADOR;
}

/**
 * Genera un radicado provisional único (cabe en VARCHAR(30)) mientras se conoce el id real.
 * @returns {string} Texto con el formato TMP-xxxxxxxxxxxxxxxx.
 */
function radicadoTemporal() {
  return `TMP-${randomBytes(8).toString('hex')}`;
}

/**
 * Da forma al JSON de una PQRS que se envía al cliente.
 * @param {object} pqrs - Instancia de Pqrs (con ciudadano y funcionario incluidos si existen).
 * @returns {object} Objeto plano listo para serializar.
 */
function aRespuesta(pqrs) {
  return {
    radicado: pqrs.radicado,
    tipo: pqrs.tipo,
    asunto: pqrs.asunto,
    descripcion: pqrs.descripcion,
    barrio: pqrs.barrio,
    estado: pqrs.estado,
    respuesta: pqrs.respuesta,
    respondidaEn: pqrs.respondidaEn,
    respondidaPor: pqrs.funcionario ? pqrs.funcionario.nombre : null,
    ciudadano: pqrs.ciudadano ? pqrs.ciudadano.nombre : undefined,
    creadaEn: pqrs.createdAt,
  };
}

/**
 * Radica una nueva PQRS a nombre del ciudadano autenticado.
 * El número de radicado se calcula con el id dentro de una transacción.
 * @param {{id:number, rol:string}} usuario - Ciudadano que radica.
 * @param {{tipo:string, asunto:string, descripcion:string, barrio?:string}} datos - Datos validados.
 * @returns {Promise<object>} PQRS creada.
 * @throws {AppError} 403 si el usuario es personal de la Alcaldía.
 */
async function crear(usuario, datos) {
  if (esPersonal(usuario)) {
    throw new AppError(403, 'Solo los ciudadanos radican PQRS.');
  }
  const creada = await sequelize.transaction(async (transaccion) => {
    const pqrs = await Pqrs.create(
      { ...datos, radicado: radicadoTemporal(), usuarioId: usuario.id },
      { transaction: transaccion },
    );
    pqrs.radicado = construirRadicado(new Date().getFullYear(), pqrs.id);
    await pqrs.save({ transaction: transaccion });
    return pqrs;
  });
  return aRespuesta(creada);
}

/**
 * Lista las PQRS con filtros y paginación.
 * El ciudadano solo ve las suyas; el personal ve todas.
 * @param {{id:number, rol:string}} usuario - Usuario autenticado.
 * @param {{estado?:string, tipo?:string, q?:string, pagina?:number, limite?:number}} filtros - Filtros opcionales.
 * @returns {Promise<{datos:object[], paginacion:object}>} Página de resultados.
 */
async function listar(usuario, { estado, tipo, q, pagina = 1, limite = 10 } = {}) {
  const donde = {};
  if (!esPersonal(usuario)) {
    donde.usuarioId = usuario.id;
  }
  if (estado) {
    donde.estado = estado;
  }
  if (tipo) {
    donde.tipo = tipo;
  }
  if (q) {
    donde[Op.or] = [{ asunto: { [Op.like]: `%${q}%` } }, { radicado: { [Op.like]: `%${q}%` } }];
  }
  const tamano = Math.min(limite, LIMITE_MAXIMO);
  const { rows, count } = await Pqrs.findAndCountAll({
    where: donde,
    include: [DATOS_CIUDADANO, DATOS_FUNCIONARIO],
    order: [['id', 'DESC']],
    limit: tamano,
    offset: (pagina - 1) * tamano,
  });
  return {
    datos: rows.map(aRespuesta),
    paginacion: { pagina, limite: tamano, total: count, paginas: Math.ceil(count / tamano) },
  };
}

/**
 * Busca una PQRS por radicado verificando que el usuario tenga permiso para verla.
 * @param {{id:number, rol:string}} usuario - Usuario autenticado.
 * @param {string} radicado - Número de radicado (PQ-AAAA-0001).
 * @returns {Promise<object>} PQRS encontrada.
 * @throws {AppError} 404 si no existe; 403 si pertenece a otro ciudadano.
 */
async function obtener(usuario, radicado) {
  const pqrs = await Pqrs.findOne({
    where: { radicado },
    include: [DATOS_CIUDADANO, DATOS_FUNCIONARIO],
  });
  if (!pqrs) {
    throw new AppError(404, 'No existe una PQRS con ese radicado.');
  }
  if (!esPersonal(usuario) && pqrs.usuarioId !== usuario.id) {
    throw new AppError(403, 'Esta PQRS pertenece a otro ciudadano.');
  }
  return aRespuesta(pqrs);
}

/**
 * Consulta pública del estado de una PQRS: no pide sesión y solo expone datos no sensibles.
 * @param {string} radicado - Número de radicado.
 * @returns {Promise<{radicado:string, tipo:string, estado:string, creadaEn:Date}>} Estado resumido.
 * @throws {AppError} 404 si no existe.
 */
async function consultaPublica(radicado) {
  const pqrs = await Pqrs.findOne({ where: { radicado } });
  if (!pqrs) {
    throw new AppError(404, 'No encontramos ese radicado.');
  }
  return {
    radicado: pqrs.radicado,
    tipo: pqrs.tipo,
    estado: pqrs.estado,
    creadaEn: pqrs.createdAt,
  };
}

/**
 * Registra la respuesta de un funcionario y cambia el estado de la PQRS.
 * @param {{id:number, rol:string}} funcionario - Funcionario autenticado.
 * @param {string} radicado - Radicado de la PQRS a responder.
 * @param {{respuesta:string, estado:string}} datos - Respuesta y nuevo estado (distinto de "radicada").
 * @returns {Promise<object>} PQRS actualizada.
 * @throws {AppError} 404 si el radicado no existe.
 */
async function responder(funcionario, radicado, { respuesta, estado }) {
  const pqrs = await Pqrs.findOne({ where: { radicado } });
  if (!pqrs) {
    throw new AppError(404, 'No existe una PQRS con ese radicado.');
  }
  pqrs.respuesta = respuesta;
  pqrs.estado = estado;
  pqrs.respondidoPorId = funcionario.id;
  pqrs.respondidaEn = new Date();
  await pqrs.save();
  return obtener(funcionario, radicado);
}

/**
 * Cuenta las PQRS por estado para el panel de inicio.
 * @param {{id:number, rol:string}} usuario - Usuario autenticado.
 * @returns {Promise<{total:number, porEstado:object}>} Total y conteo por cada estado.
 */
async function resumen(usuario) {
  const donde = esPersonal(usuario) ? {} : { usuarioId: usuario.id };
  const filas = await Pqrs.findAll({
    attributes: ['estado', [fn('COUNT', col('id')), 'cantidad']],
    where: donde,
    group: ['estado'],
    raw: true,
  });
  const porEstado = Object.fromEntries(Object.values(ESTADOS_PQRS).map((e) => [e, 0]));
  filas.forEach((fila) => {
    porEstado[fila.estado] = Number(fila.cantidad);
  });
  const total = Object.values(porEstado).reduce((suma, n) => suma + n, 0);
  return { total, porEstado };
}

module.exports = { crear, listar, obtener, consultaPublica, responder, resumen };
