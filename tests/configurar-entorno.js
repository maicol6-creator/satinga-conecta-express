/**
 * @file Prepara el entorno de pruebas: se ejecuta antes de cada archivo de test.
 * Por defecto usa SQLite en memoria (no necesita instalar nada).
 * Para probar contra MySQL/MariaDB real: TEST_DB_DIALECT=mysql npm test
 * (usa la base "satinga_conecta_test" para no tocar los datos de desarrollo).
 */
'use strict';

process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = process.env.TEST_DB_DIALECT || 'sqlite';
if (process.env.DB_DIALECT === 'mysql') {
  process.env.DB_NAME = process.env.TEST_DB_NAME || 'satinga_conecta_test';
}
