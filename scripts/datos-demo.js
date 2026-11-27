/**
 * @file Datos de demostración: usuarios y PQRS de ejemplo (se crean solo si no existen).
 */
'use strict';

const bcrypt = require('bcryptjs');
const config = require('../src/config/env');
const { Usuario } = require('../src/models');
const pqrsService = require('../src/services/pqrs.service');
const { ROLES } = require('../src/utils/catalogos');

/**
 * Inserta usuarios y PQRS de ejemplo si la base de datos está vacía.
 * @returns {Promise<boolean>} true si sembró datos, false si ya existían.
 */
async function sembrarDatosDemo() {
  if (await Usuario.findOne({ where: { usuario: 'maicol' } })) {
    return false;
  }
  const hash = (clave) => bcrypt.hash(clave, config.costoBcrypt);
  const maicol = await Usuario.create({
    nombre: 'Maicol Caicedo',
    usuario: 'maicol',
    claveHash: await hash('Satinga2026'),
    rol: ROLES.CIUDADANO,
  });
  await Usuario.create({
    nombre: 'Laura Quiñones (Alcaldía)',
    usuario: 'laura',
    claveHash: await hash('Funcionario2026'),
    rol: ROLES.FUNCIONARIO,
  });
  await pqrsService.crear(maicol, {
    tipo: 'peticion',
    asunto: 'Alumbrado público en el muelle',
    descripcion:
      'Solicito la revisión de las lámparas del muelle principal; llevan varias noches apagadas.',
    barrio: 'Muelle principal',
  });
  await pqrsService.crear(maicol, {
    tipo: 'queja',
    asunto: 'Demora en la recolección de basuras',
    descripcion:
      'En el barrio Pueblo Nuevo la recolección no pasa desde hace dos semanas y se acumulan residuos.',
    barrio: 'Pueblo Nuevo',
  });
  return true;
}

module.exports = { sembrarDatosDemo };
