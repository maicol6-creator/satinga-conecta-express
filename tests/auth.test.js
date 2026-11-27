/**
 * @file Pruebas de integración de autenticación (/api/auth) contra la base de datos.
 */
'use strict';

const request = require('supertest');
const { crearApp, prepararBaseDeDatos, sequelize, CLAVE } = require('./ayudas');
const { Usuario } = require('../src/models');

const app = crearApp();

beforeAll(prepararBaseDeDatos);
afterAll(() => sequelize.close());

describe('POST /api/auth/registro', () => {
  test('crea un ciudadano y guarda la clave cifrada', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ nombre: 'Rosa Mina', usuario: 'Rosa', clave: 'ClaveSegura1' });
    expect(res.status).toBe(201);
    expect(res.body.datos).toMatchObject({ usuario: 'rosa', rol: 'ciudadano' });
    expect(res.body.datos.claveHash).toBeUndefined();

    const enBd = await Usuario.findOne({ where: { usuario: 'rosa' } });
    expect(enBd.claveHash).not.toContain('ClaveSegura1');
    expect(enBd.claveHash.startsWith('$2')).toBe(true);
  });

  test('rechaza usuario repetido con 409', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ nombre: 'Otra Ana', usuario: 'ana', clave: 'ClaveSegura1' });
    expect(res.status).toBe(409);
  });

  test('valida los datos con 400 y detalle por campo', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ nombre: 'A', usuario: 'x y', clave: '123' });
    expect(res.status).toBe(400);
    expect(res.body.detalles.map((d) => d.campo)).toEqual(['nombre', 'usuario', 'clave']);
  });
});

describe('POST /api/auth/login', () => {
  test('entrega un token con credenciales correctas', async () => {
    const res = await request(app).post('/api/auth/login').send({ usuario: 'ANA', clave: CLAVE });
    expect(res.status).toBe(200);
    expect(res.body.datos.token).toEqual(expect.any(String));
    expect(res.body.datos.usuario.nombre).toBe('Ana Ciudadana');
  });

  test('responde lo mismo si la clave es mala o el usuario no existe', async () => {
    const mala = await request(app)
      .post('/api/auth/login')
      .send({ usuario: 'ana', clave: 'incorrecta' });
    const inexistente = await request(app)
      .post('/api/auth/login')
      .send({ usuario: 'nadie', clave: CLAVE });
    expect(mala.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(mala.body.mensaje).toBe(inexistente.body.mensaje);
  });
});

describe('GET /api/auth/perfil', () => {
  test('exige token', async () => {
    expect((await request(app).get('/api/auth/perfil')).status).toBe(401);
    const res = await request(app)
      .get('/api/auth/perfil')
      .set('Authorization', 'Bearer token-falso');
    expect(res.status).toBe(401);
  });

  test('devuelve el perfil con token válido', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ usuario: 'laura', clave: CLAVE });
    const res = await request(app)
      .get('/api/auth/perfil')
      .set('Authorization', `Bearer ${login.body.datos.token}`);
    expect(res.status).toBe(200);
    expect(res.body.datos.rol).toBe('funcionario');
  });
});
