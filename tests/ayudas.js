/**
 * @file Funciones auxiliares compartidas por las pruebas.
 */
'use strict';

const bcrypt = require('bcryptjs');
const request = require('supertest');
const { sequelize, Usuario } = require('../src/models');
const { crearApp } = require('../src/app');

const CLAVE = 'Clave12345';

/**
 * Reinicia la base de datos y crea un ciudadano, otro ciudadano y un funcionario.
 * @returns {Promise<void>} Promesa resuelta cuando la base está lista.
 */
async function prepararBaseDeDatos() {
  await sequelize.sync({ force: true });
  const claveHash = await bcrypt.hash(CLAVE, 4);
  await Usuario.bulkCreate([
    { nombre: 'Ana Ciudadana', usuario: 'ana', claveHash, rol: 'ciudadano' },
    { nombre: 'Luis Ciudadano', usuario: 'luis', claveHash, rol: 'ciudadano' },
    { nombre: 'Laura Funcionaria', usuario: 'laura', claveHash, rol: 'funcionario' },
  ]);
}

/**
 * Inicia sesión por la API y devuelve el token.
 * @param {import('express').Express} app - Aplicación Express.
 * @param {string} usuario - Nombre de usuario.
 * @returns {Promise<string>} Token JWT.
 */
async function tokenDe(app, usuario) {
  const res = await request(app).post('/api/auth/login').send({ usuario, clave: CLAVE });
  return res.body.datos.token;
}

/**
 * Datos válidos para radicar una PQRS (se pueden sobrescribir campos).
 * @param {object} [cambios] - Campos a reemplazar.
 * @returns {object} Cuerpo de la petición.
 */
function pqrsValida(cambios = {}) {
  return {
    tipo: 'queja',
    asunto: 'Falta de agua en el barrio',
    descripcion: 'Desde hace una semana no llega agua potable a las viviendas del sector.',
    barrio: 'Pueblo Nuevo',
    ...cambios,
  };
}

module.exports = { crearApp, prepararBaseDeDatos, tokenDe, pqrsValida, sequelize, CLAVE };
