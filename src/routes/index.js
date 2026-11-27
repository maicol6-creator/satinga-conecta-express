/**
 * @file Enrutador principal de la API: agrupa los módulos bajo /api.
 */
'use strict';

const { Router } = require('express');
const authRoutes = require('./auth.routes');
const pqrsRoutes = require('./pqrs.routes');

const router = Router();

router.get('/salud', (_req, res) => {
  res.json({ ok: true, servicio: 'Satinga Conecta - PQRS', hora: new Date().toISOString() });
});
router.use('/auth', authRoutes);
router.use('/', pqrsRoutes);

module.exports = router;
