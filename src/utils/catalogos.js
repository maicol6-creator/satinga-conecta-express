/**
 * @file Catálogos de valores permitidos (roles, tipos y estados de la PQRS).
 * Se definen una sola vez para que modelos, validaciones y front-end coincidan.
 */
'use strict';

const ROLES = Object.freeze({
  CIUDADANO: 'ciudadano',
  FUNCIONARIO: 'funcionario',
  ADMINISTRADOR: 'administrador',
});

const TIPOS_PQRS = Object.freeze(['peticion', 'queja', 'reclamo', 'sugerencia']);

const ESTADOS_PQRS = Object.freeze({
  RADICADA: 'radicada',
  EN_TRAMITE: 'en_tramite',
  RESPONDIDA: 'respondida',
  CERRADA: 'cerrada',
});

module.exports = { ROLES, TIPOS_PQRS, ESTADOS_PQRS };
