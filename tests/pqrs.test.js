/**
 * @file Pruebas de integración del módulo PQRS (/api/pqrs y /api/consulta).
 */
'use strict';

const request = require('supertest');
const { crearApp, prepararBaseDeDatos, tokenDe, pqrsValida, sequelize } = require('./ayudas');

const app = crearApp();
let tokenAna;
let tokenLuis;
let tokenLaura;
let radicadoAna;

/**
 * Cabecera de autorización para una petición.
 * @param {string} token - Token JWT.
 * @returns {{Authorization:string}} Cabecera lista para `.set()`.
 */
const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  await prepararBaseDeDatos();
  tokenAna = await tokenDe(app, 'ana');
  tokenLuis = await tokenDe(app, 'luis');
  tokenLaura = await tokenDe(app, 'laura');
});
afterAll(() => sequelize.close());

describe('radicar PQRS (POST /api/pqrs)', () => {
  test('el ciudadano radica y recibe número de radicado', async () => {
    const res = await request(app).post('/api/pqrs').set(auth(tokenAna)).send(pqrsValida());
    expect(res.status).toBe(201);
    expect(res.body.datos.radicado).toMatch(/^PQ-\d{4}-0001$/);
    expect(res.body.datos.estado).toBe('radicada');
    radicadoAna = res.body.datos.radicado;
  });

  test('exige sesión', async () => {
    expect((await request(app).post('/api/pqrs').send(pqrsValida())).status).toBe(401);
  });

  test('valida los campos en el servidor', async () => {
    const res = await request(app)
      .post('/api/pqrs')
      .set(auth(tokenAna))
      .send({ tipo: 'otro', asunto: 'abc', descripcion: 'corta' });
    expect(res.status).toBe(400);
    expect(res.body.detalles.map((d) => d.campo)).toEqual(['tipo', 'asunto', 'descripcion']);
  });

  test('el funcionario no puede radicar', async () => {
    const res = await request(app).post('/api/pqrs').set(auth(tokenLaura)).send(pqrsValida());
    expect(res.status).toBe(403);
  });

  test('guarda texto con comillas y HTML como texto literal (sin inyección SQL)', async () => {
    const res = await request(app)
      .post('/api/pqrs')
      .set(auth(tokenAna))
      .send(pqrsValida({ asunto: "x'); DROP TABLE pqrs;-- <b>", barrio: 'Ñapi' }));
    expect(res.status).toBe(201);
    const detalle = await request(app)
      .get(`/api/pqrs/${res.body.datos.radicado}`)
      .set(auth(tokenAna));
    expect(detalle.body.datos.asunto).toBe("x'); DROP TABLE pqrs;-- <b>");
    expect(detalle.body.datos.barrio).toBe('Ñapi');
  });
});

describe('consultar PQRS', () => {
  beforeAll(async () => {
    await request(app)
      .post('/api/pqrs')
      .set(auth(tokenLuis))
      .send(pqrsValida({ tipo: 'sugerencia', asunto: 'Más WiFi gratis' }));
  });

  test('el ciudadano solo lista las suyas', async () => {
    const res = await request(app).get('/api/pqrs').set(auth(tokenLuis));
    expect(res.status).toBe(200);
    expect(res.body.datos).toHaveLength(1);
    expect(res.body.datos[0].asunto).toBe('Más WiFi gratis');
  });

  test('el funcionario lista todas, con paginación y filtros', async () => {
    const todas = await request(app).get('/api/pqrs').set(auth(tokenLaura));
    expect(todas.body.paginacion.total).toBe(3);
    const pagina = await request(app).get('/api/pqrs?limite=2&pagina=2').set(auth(tokenLaura));
    expect(pagina.body.datos).toHaveLength(1);
    expect(pagina.body.paginacion.paginas).toBe(2);
    const filtradas = await request(app)
      .get('/api/pqrs?tipo=sugerencia&q=wifi')
      .set(auth(tokenLaura));
    expect(filtradas.body.datos).toHaveLength(1);
  });

  test('rechaza filtros inválidos con 400', async () => {
    expect(
      (await request(app).get('/api/pqrs?estado=inventado').set(auth(tokenLaura))).status,
    ).toBe(400);
  });

  test('un ciudadano no ve la PQRS de otro (403) y un radicado inexistente da 404', async () => {
    expect((await request(app).get(`/api/pqrs/${radicadoAna}`).set(auth(tokenLuis))).status).toBe(
      403,
    );
    expect((await request(app).get('/api/pqrs/PQ-2026-9999').set(auth(tokenAna))).status).toBe(404);
    expect((await request(app).get('/api/pqrs/malo').set(auth(tokenAna))).status).toBe(400);
  });

  test('consulta pública: sin sesión y sin datos personales', async () => {
    const res = await request(app).get(`/api/consulta/${radicadoAna.toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(res.body.datos).toEqual({
      radicado: radicadoAna,
      tipo: 'queja',
      estado: 'radicada',
      creadaEn: expect.any(String),
    });
    expect((await request(app).get('/api/consulta/PQ-2026-9999')).status).toBe(404);
  });
});

describe('responder PQRS (PATCH /api/pqrs/:radicado/respuesta)', () => {
  test('solo el personal puede responder', async () => {
    const res = await request(app)
      .patch(`/api/pqrs/${radicadoAna}/respuesta`)
      .set(auth(tokenAna))
      .send({ respuesta: 'Me respondo yo mismo.', estado: 'respondida' });
    expect(res.status).toBe(403);
  });

  test('el funcionario responde y el ciudadano lo ve', async () => {
    const res = await request(app)
      .patch(`/api/pqrs/${radicadoAna}/respuesta`)
      .set(auth(tokenLaura))
      .send({ respuesta: 'Programamos una cuadrilla para el jueves.', estado: 'respondida' });
    expect(res.status).toBe(200);
    expect(res.body.datos).toMatchObject({
      estado: 'respondida',
      respondidaPor: 'Laura Funcionaria',
    });

    const visto = await request(app).get(`/api/pqrs/${radicadoAna}`).set(auth(tokenAna));
    expect(visto.body.datos.respuesta).toBe('Programamos una cuadrilla para el jueves.');
  });

  test('no acepta volver a "radicada" ni respuestas cortas', async () => {
    const res = await request(app)
      .patch(`/api/pqrs/${radicadoAna}/respuesta`)
      .set(auth(tokenLaura))
      .send({ respuesta: 'corta', estado: 'radicada' });
    expect(res.status).toBe(400);
  });
});

describe('resumen y API en general', () => {
  test('cuenta las PQRS por estado según el rol', async () => {
    const personal = await request(app).get('/api/pqrs/resumen').set(auth(tokenLaura));
    expect(personal.body.datos.total).toBe(3);
    expect(personal.body.datos.porEstado.respondida).toBe(1);
    const ciudadano = await request(app).get('/api/pqrs/resumen').set(auth(tokenLuis));
    expect(ciudadano.body.datos.total).toBe(1);
  });

  test('la ruta de salud responde y las rutas inexistentes dan 404 en JSON', async () => {
    expect((await request(app).get('/api/salud')).body.ok).toBe(true);
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
  });

  test('un JSON mal formado da 400 y las cabeceras de seguridad están activas', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{malo');
    expect(res.status).toBe(400);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
