/**
 * @file Modelo Usuario: ciudadanos, funcionarios y administradores de Satinga Conecta.
 */
'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ROLES } = require('../utils/catalogos');

const Usuario = sequelize.define(
  'Usuario',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(80), allowNull: false },
    usuario: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    claveHash: { type: DataTypes.STRING(100), allowNull: false },
    rol: {
      type: DataTypes.ENUM(...Object.values(ROLES)),
      allowNull: false,
      defaultValue: ROLES.CIUDADANO,
    },
  },
  { tableName: 'usuarios', underscored: true },
);

module.exports = Usuario;
