/**
 * @file Modelo Pqrs: petición, queja, reclamo o sugerencia radicada por un ciudadano.
 */
'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { TIPOS_PQRS, ESTADOS_PQRS } = require('../utils/catalogos');

const Pqrs = sequelize.define(
  'Pqrs',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    radicado: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    tipo: { type: DataTypes.ENUM(...TIPOS_PQRS), allowNull: false },
    asunto: { type: DataTypes.STRING(120), allowNull: false },
    descripcion: { type: DataTypes.TEXT, allowNull: false },
    barrio: { type: DataTypes.STRING(80), allowNull: true },
    estado: {
      type: DataTypes.ENUM(...Object.values(ESTADOS_PQRS)),
      allowNull: false,
      defaultValue: ESTADOS_PQRS.RADICADA,
    },
    respuesta: { type: DataTypes.TEXT, allowNull: true },
    respondidaEn: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'pqrs', underscored: true },
);

module.exports = Pqrs;
