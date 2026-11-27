-- ============================================================================
-- Satinga Conecta - Módulo PQRS (GA7-220501096-AA3-EV01)
-- Script para MySQL 5.7+/8 y MariaDB (XAMPP / MySQL Workbench / phpMyAdmin).
-- Las tablas son las mismas que crea Sequelize con "npm run db:init".
-- Usuarios de demostración: maicol / Satinga2026 (ciudadano), laura / Funcionario2026 (funcionario).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS satinga_conecta
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE satinga_conecta;

-- Usuarios: ciudadanos, funcionarios y administradores (la clave se guarda cifrada con bcrypt).
CREATE TABLE IF NOT EXISTS usuarios (
  id         INT          NOT NULL AUTO_INCREMENT,
  nombre     VARCHAR(80)  NOT NULL,
  usuario    VARCHAR(30)  NOT NULL,
  clave_hash VARCHAR(100) NOT NULL,
  rol        ENUM('ciudadano','funcionario','administrador') NOT NULL DEFAULT 'ciudadano',
  created_at DATETIME     NOT NULL,
  updated_at DATETIME     NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_usuario (usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- PQRS: peticiones, quejas, reclamos y sugerencias radicadas por los ciudadanos.
CREATE TABLE IF NOT EXISTS pqrs (
  id                INT          NOT NULL AUTO_INCREMENT,
  radicado          VARCHAR(30)  NOT NULL,
  tipo              ENUM('peticion','queja','reclamo','sugerencia') NOT NULL,
  asunto            VARCHAR(120) NOT NULL,
  descripcion       TEXT         NOT NULL,
  barrio            VARCHAR(80)  NULL,
  estado            ENUM('radicada','en_tramite','respondida','cerrada') NOT NULL DEFAULT 'radicada',
  respuesta         TEXT         NULL,
  respondida_en     DATETIME     NULL,
  created_at        DATETIME     NOT NULL,
  updated_at        DATETIME     NOT NULL,
  usuario_id        INT          NOT NULL,
  respondido_por_id INT          NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pqrs_radicado (radicado),
  KEY idx_pqrs_usuario (usuario_id),
  KEY idx_pqrs_respondido_por (respondido_por_id),
  CONSTRAINT fk_pqrs_usuario     FOREIGN KEY (usuario_id)        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pqrs_funcionario FOREIGN KEY (respondido_por_id) REFERENCES usuarios (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de demostración (se ignoran si ya existen).
INSERT IGNORE INTO usuarios (id, nombre, usuario, clave_hash, rol, created_at, updated_at) VALUES
  (1, 'Maicol Caicedo', 'maicol', '$2b$10$VzBArF7gHLxjwPCrS8wdout1C3YT.nvGz45mHRMSj7STCpUU1XBXm', 'ciudadano', NOW(), NOW()),
  (2, 'Laura Quiñones (Alcaldía)', 'laura', '$2b$10$axAWSkyr8hlsa4Or4guOE.qGaIqQ9ptp.J4hmUPBSG4gVWtimwFg2', 'funcionario', NOW(), NOW());

INSERT IGNORE INTO pqrs (id, radicado, tipo, asunto, descripcion, barrio, estado, created_at, updated_at, usuario_id) VALUES
  (1, CONCAT('PQ-', YEAR(NOW()), '-0001'), 'peticion', 'Alumbrado público en el muelle',
   'Solicito la revisión de las lámparas del muelle principal; llevan varias noches apagadas.',
   'Muelle principal', 'radicada', NOW(), NOW(), 1),
  (2, CONCAT('PQ-', YEAR(NOW()), '-0002'), 'queja', 'Demora en la recolección de basuras',
   'En el barrio Pueblo Nuevo la recolección no pasa desde hace dos semanas y se acumulan residuos.',
   'Pueblo Nuevo', 'radicada', NOW(), NOW(), 1);

-- Consultas útiles para comprobar:
-- SELECT radicado, tipo, estado FROM pqrs;
-- SELECT estado, COUNT(*) AS cantidad FROM pqrs GROUP BY estado;
