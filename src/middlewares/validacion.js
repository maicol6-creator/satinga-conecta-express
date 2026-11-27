/**
 * @file Reglas de validación de entrada (express-validator) y su middleware de resultado.
 * Se valida SIEMPRE en el servidor, aunque el formulario del navegador también valide.
 */
'use strict';

const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/app-error');
const { TIPOS_PQRS, ESTADOS_PQRS } = require('../utils/catalogos');

/**
 * Convierte los errores de express-validator en un AppError 400 con detalle por campo.
 * @param {import('express').Request} req - Petición ya procesada por las reglas.
 * @param {import('express').Response} _res - Respuesta (no se usa).
 * @param {import('express').NextFunction} next - Siguiente middleware.
 * @returns {void}
 */
function revisarResultado(req, _res, next) {
  const resultado = validationResult(req);
  if (!resultado.isEmpty()) {
    const detalles = resultado.array().map((e) => ({ campo: e.path, mensaje: e.msg }));
    throw new AppError(400, 'Hay datos que debes corregir.', detalles);
  }
  next();
}

const reglasRegistro = [
  body('nombre')
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage('Escribe tu nombre (3 a 80 caracteres).'),
  body('usuario')
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9._]{3,30}$/)
    .withMessage('Usa de 3 a 30 caracteres: minúsculas, números, punto o guion bajo.'),
  body('clave')
    .isLength({ min: 8, max: 72 })
    .withMessage('La contraseña debe tener entre 8 y 72 caracteres.'),
];

const reglasLogin = [
  body('usuario').trim().toLowerCase().notEmpty().withMessage('Escribe tu usuario.'),
  body('clave').notEmpty().withMessage('Escribe tu contraseña.'),
];

const reglasNuevaPqrs = [
  body('tipo').isIn(TIPOS_PQRS).withMessage('Selecciona el tipo de solicitud.'),
  body('asunto')
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('El asunto debe tener entre 5 y 120 caracteres.'),
  body('descripcion')
    .trim()
    .isLength({ min: 20, max: 1500 })
    .withMessage('Describe tu solicitud (20 a 1500 caracteres).'),
  body('barrio')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 80 })
    .withMessage('El barrio admite máximo 80 caracteres.'),
];

const reglasRadicado = [
  param('radicado')
    .trim()
    .toUpperCase()
    .matches(/^PQ-\d{4}-\d{4,}$/)
    .withMessage('El radicado debe tener el formato PQ-2026-0001.'),
];

const reglasResponder = [
  ...reglasRadicado,
  body('respuesta')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('La respuesta debe tener entre 10 y 1500 caracteres.'),
  body('estado')
    .isIn([ESTADOS_PQRS.EN_TRAMITE, ESTADOS_PQRS.RESPONDIDA, ESTADOS_PQRS.CERRADA])
    .withMessage('El estado debe ser en_tramite, respondida o cerrada.'),
];

const reglasListado = [
  query('estado').optional().isIn(Object.values(ESTADOS_PQRS)).withMessage('Estado no válido.'),
  query('tipo').optional().isIn(TIPOS_PQRS).withMessage('Tipo no válido.'),
  query('q')
    .optional()
    .trim()
    .isLength({ max: 60 })
    .withMessage('La búsqueda admite máximo 60 caracteres.'),
  query('pagina')
    .optional()
    .isInt({ min: 1 })
    .toInt()
    .withMessage('La página debe ser un número mayor a 0.'),
  query('limite')
    .optional()
    .isInt({ min: 1, max: 50 })
    .toInt()
    .withMessage('El límite debe estar entre 1 y 50.'),
];

module.exports = {
  revisarResultado,
  reglasRegistro,
  reglasLogin,
  reglasNuevaPqrs,
  reglasRadicado,
  reglasResponder,
  reglasListado,
};
