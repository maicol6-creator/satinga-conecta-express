/**
 * @file Lógica de negocio de autenticación: registro, inicio de sesión y tokens JWT.
 */
'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { Usuario } = require('../models');
const AppError = require('../utils/app-error');
const { ROLES } = require('../utils/catalogos');

/**
 * Quita los datos sensibles del usuario antes de enviarlo al cliente.
 * @param {import('../models/usuario.model')} usuario - Instancia del modelo.
 * @returns {{id:number, nombre:string, usuario:string, rol:string}} Datos públicos.
 */
function aPublico(usuario) {
  return { id: usuario.id, nombre: usuario.nombre, usuario: usuario.usuario, rol: usuario.rol };
}

/**
 * Firma un token JWT con la identidad y el rol del usuario.
 * @param {import('../models/usuario.model')} usuario - Usuario autenticado.
 * @returns {string} Token JWT.
 */
function generarToken(usuario) {
  return jwt.sign({ sub: usuario.id, rol: usuario.rol }, config.jwt.secreto, {
    expiresIn: config.jwt.expiracion,
  });
}

/**
 * Registra un nuevo ciudadano. La clave se guarda siempre cifrada (bcrypt).
 * @param {{nombre:string, usuario:string, clave:string}} datos - Datos del formulario de registro.
 * @returns {Promise<object>} Usuario creado (sin la clave).
 * @throws {AppError} 409 si el nombre de usuario ya existe.
 */
async function registrar({ nombre, usuario, clave }) {
  const existente = await Usuario.findOne({ where: { usuario } });
  if (existente) {
    throw new AppError(409, 'Ese nombre de usuario ya está en uso.');
  }
  const claveHash = await bcrypt.hash(clave, config.costoBcrypt);
  const creado = await Usuario.create({ nombre, usuario, claveHash, rol: ROLES.CIUDADANO });
  return aPublico(creado);
}

/**
 * Valida las credenciales y entrega un token de sesión.
 * @param {{usuario:string, clave:string}} credenciales - Usuario y contraseña.
 * @returns {Promise<{token:string, usuario:object}>} Token y datos públicos del usuario.
 * @throws {AppError} 401 con mensaje genérico si las credenciales no son correctas.
 */
async function iniciarSesion({ usuario, clave }) {
  const encontrado = await Usuario.findOne({ where: { usuario } });
  // Mismo mensaje para "no existe" y "clave incorrecta": no revela qué usuarios existen.
  const valido = encontrado ? await bcrypt.compare(clave, encontrado.claveHash) : false;
  if (!valido) {
    throw new AppError(401, 'Usuario o contraseña incorrectos.');
  }
  return { token: generarToken(encontrado), usuario: aPublico(encontrado) };
}

/**
 * Verifica un token y devuelve el usuario al que pertenece.
 * @param {string} token - Token JWT recibido en la cabecera Authorization.
 * @returns {Promise<import('../models/usuario.model')>} Usuario de la base de datos.
 * @throws {AppError} 401 si el token es inválido, está vencido o el usuario ya no existe.
 */
async function usuarioDesdeToken(token) {
  let carga;
  try {
    carga = jwt.verify(token, config.jwt.secreto);
  } catch {
    throw new AppError(401, 'Sesión inválida o vencida. Inicia sesión de nuevo.');
  }
  const usuario = await Usuario.findByPk(carga.sub);
  if (!usuario) {
    throw new AppError(401, 'El usuario de esta sesión ya no existe.');
  }
  return usuario;
}

module.exports = { registrar, iniciarSesion, usuarioDesdeToken, aPublico };
