/**
 * @file Rutas del módulo PQRS (/api/pqrs y /api/consulta).
 */
'use strict';

const { Router } = require('express');
const controlador = require('../controllers/pqrs.controller');
const { autenticar, permitirRoles } = require('../middlewares/autenticacion');
const {
  reglasNuevaPqrs,
  reglasRadicado,
  reglasResponder,
  reglasListado,
  revisarResultado,
} = require('../middlewares/validacion');
const { ROLES } = require('../utils/catalogos');

const router = Router();

// Pública: cualquier persona puede consultar el estado de un radicado.
router.get('/consulta/:radicado', reglasRadicado, revisarResultado, controlador.consultaPublica);

// Privadas: requieren sesión.
router.use('/pqrs', autenticar);
router.post('/pqrs', reglasNuevaPqrs, revisarResultado, controlador.crear);
router.get('/pqrs', reglasListado, revisarResultado, controlador.listar);
router.get('/pqrs/resumen', controlador.resumen);
router.get('/pqrs/:radicado', reglasRadicado, revisarResultado, controlador.obtener);
router.patch(
  '/pqrs/:radicado/respuesta',
  permitirRoles(ROLES.FUNCIONARIO, ROLES.ADMINISTRADOR),
  reglasResponder,
  revisarResultado,
  controlador.responder,
);

module.exports = router;
