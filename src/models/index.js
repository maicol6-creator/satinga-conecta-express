/**
 * @file Punto único de acceso a los modelos y definición de sus relaciones.
 */
'use strict';

const sequelize = require('../config/database');
const Usuario = require('./usuario.model');
const Pqrs = require('./pqrs.model');

// Un ciudadano radica muchas PQRS (relación 1:N).
Usuario.hasMany(Pqrs, { as: 'pqrsRadicadas', foreignKey: { name: 'usuarioId', allowNull: false } });
Pqrs.belongsTo(Usuario, { as: 'ciudadano', foreignKey: { name: 'usuarioId', allowNull: false } });

// Un funcionario responde muchas PQRS (relación 1:N, opcional hasta que se responda).
Usuario.hasMany(Pqrs, { as: 'pqrsRespondidas', foreignKey: 'respondidoPorId' });
Pqrs.belongsTo(Usuario, { as: 'funcionario', foreignKey: 'respondidoPorId' });

module.exports = { sequelize, Usuario, Pqrs };
