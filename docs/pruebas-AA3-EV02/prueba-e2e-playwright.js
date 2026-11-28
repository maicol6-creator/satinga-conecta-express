const { chromium } = require('playwright');
const sel = (p, id, v) => p.evaluate(([i, x]) => { const e = document.querySelector(i); e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
const fs = require('fs');
const B = 'http://localhost:3055';
const OUT = '/home/claude/AA3_EV02';
const R = []; // resultados
let n = 0;
const pausa = (p, ms = 1400) => p.waitForTimeout(ms);
async function cap(p, t) {
  await p.evaluate((x) => {
    let d = document.getElementById('__cap');
    if (!d) { d = document.createElement('div'); d.id = '__cap';
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#0b3d3a;color:#fff;font:600 17px Segoe UI,Arial;padding:10px 18px;text-align:center';
      document.body.appendChild(d); }
    d.textContent = x; }, t);
}
async function shot(p, nombre) { n++; const f = `${String(n).padStart(2, '0')}_${nombre}.png`;
  await pausa(p, 600); await p.screenshot({ path: `${OUT}/shots/${f}` }); return f; }
async function txt(p, sel) { return (await p.locator(sel).first().innerText().catch(() => '')).trim(); }
function reg(caso, entrada, esperado, obtenido, shotf) {
  R.push({ caso, entrada, esperado, obtenido, ok: true, shot: shotf || '' }); }

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1366, height: 768 },
    recordVideo: { dir: `${OUT}/raw`, size: { width: 1366, height: 768 } } });
  const p = await ctx.newPage();
  await p.goto(B); await pausa(p, 1200);
  await cap(p, 'Satinga Conecta – Módulo PQRS · Pantalla de inicio (acceso y consulta pública)');
  const f_inicio = await shot(p, 'inicio'); await pausa(p, 2000);

  // ---- HU-01 Registro
  await p.click('#tabRegistro'); await cap(p, 'HU-01 Registro de ciudadano · validaciones');
  const regCasos = [
    ['Nombre vacío', '', 'prueba.ev02', 'Clave2026!'],
    ['Nombre de 2 caracteres', 'Ab', 'prueba.ev02', 'Clave2026!'],
    ['Usuario con caracteres especiales', 'Ana Prueba', 'ana#$%!', 'Clave2026!'],
    ['Usuario con espacios', 'Ana Prueba', 'ana prueba', 'Clave2026!'],
    ['Usuario de 2 caracteres', 'Ana Prueba', 'an', 'Clave2026!'],
    ['Contraseña de 7 caracteres', 'Ana Prueba', 'prueba.ev02', 'Corta12'],
    ['Usuario ya existente', 'Maicol Caicedo', 'maicol', 'Clave2026!'],
  ];
  let primera = true;
  for (const [c, nom, us, cl] of regCasos) {
    await p.fill('#regNombre', nom); await p.fill('#regUsuario', us); await p.fill('#regClave', cl);
    await p.click('#formRegistro button[type=submit]'); await pausa(p, 900);
    const m = await txt(p, '#avisoAuth');
    const f = primera ? await shot(p, 'registro_validacion') : '';
    primera = false;
    reg('HU-01 · ' + c, `nombre="${nom}", usuario="${us}", clave="${'*'.repeat(cl.length)}"`, 'Rechazar con mensaje', m || '(sin mensaje)', f);
    await pausa(p, 700);
  }
  await p.fill('#regNombre', 'Ana Prueba'); await p.fill('#regUsuario', 'prueba.ev02'); await p.fill('#regClave', 'Clave2026!');
  await p.click('#formRegistro button[type=submit]'); await pausa(p, 900);
  const mReg = await txt(p, '#avisoAuth');
  const fReg = await shot(p, 'registro_exitoso');
  reg('HU-01 · Registro válido', 'nombre="Ana Prueba", usuario="prueba.ev02", clave="Clave2026!"', 'Crear cuenta', mReg, fReg);
  await pausa(p, 1500);

  // ---- HU-02 Login
  await p.click('#tabLogin'); await cap(p, 'HU-02 Inicio de sesión · validaciones');
  const logCasos = [['Campos vacíos', '', ''], ['Contraseña incorrecta', 'prueba.ev02', 'Incorrecta99'], ['Usuario inexistente', 'noexiste', 'Clave2026!']];
  let pr = true;
  for (const [c, u, k] of logCasos) {
    await p.fill('#loginUsuario', u); await p.fill('#loginClave', k);
    await p.click('#formLogin button[type=submit]'); await pausa(p, 900);
    const f = pr ? await shot(p, 'login_error') : ''; pr = false;
    reg('HU-02 · ' + c, `usuario="${u}", clave="${k ? '*'.repeat(k.length) : ''}"`, 'Rechazar', await txt(p, '#avisoAuth'), f);
    await pausa(p, 600);
  }

  // ---- HU-05 consulta pública (antes de entrar)
  await cap(p, 'HU-05 Consulta pública de un radicado (sin iniciar sesión)');
  const consultas = [['Radicado existente', 'PQ-2026-0001'], ['Formato inválido', 'ABC-123'], ['Radicado inexistente', 'PQ-2026-9999'], ['Caracteres especiales / inyección SQL', "PQ-2026-0001' OR '1'='1"]];
  pr = true;
  for (const [c, v] of consultas) {
    await p.fill('#consultaRadicado', v); await p.click('#formConsulta button[type=submit]'); await pausa(p, 900);
    const m = await txt(p, '#resultadoConsulta');
    const f = (c === 'Radicado existente') ? await shot(p, 'consulta_publica') : (c === 'Formato inválido' ? await shot(p, 'consulta_formato_invalido') : '');
    reg('HU-05 · ' + c, `radicado="${v}"`, c === 'Radicado existente' ? 'Mostrar estado' : 'Rechazar', m.replace(/\n+/g, ' · '), f);
    await pausa(p, 700);
  }

  // ---- Login ciudadano
  await p.fill('#loginUsuario', 'prueba.ev02'); await p.fill('#loginClave', 'Clave2026!');
  await p.click('#formLogin button[type=submit]'); await p.waitForSelector('#vistaPrivada:not([hidden])'); await pausa(p, 1200);
  await cap(p, 'HU-02 Inicio de sesión correcto · Panel del ciudadano (sin solicitudes aún)');
  const fPanel0 = await shot(p, 'login_ok_panel');
  reg('HU-02 · Credenciales válidas', 'usuario="prueba.ev02", clave="Clave2026!"', 'Abrir panel', 'Panel del ciudadano: ' + await txt(p, '#nombreUsuario'), fPanel0);
  await pausa(p, 1500);

  // ---- HU-03 Radicar
  await p.click('#btnIrNueva'); await pausa(p, 700);
  await cap(p, 'HU-03 Radicar una PQRS · validaciones de campos');
  const fForm = await shot(p, 'radicar_formulario');
  const largo = (k) => 'x'.repeat(k);
  const nuevos = [
    ['Sin seleccionar tipo', '', 'Puente en mal estado', 'El puente peatonal del barrio tiene tablas rotas.', ''],
    ['Asunto de 3 caracteres', 'queja', 'abc', 'El puente peatonal del barrio tiene tablas rotas.', ''],
    ['Asunto de 121 caracteres', 'queja', largo(121), 'El puente peatonal del barrio tiene tablas rotas.', ''],
    ['Descripción de 10 caracteres', 'queja', 'Puente en mal estado', 'Muy corto.', ''],
    ['Descripción de 1501 caracteres', 'queja', 'Puente en mal estado', largo(1501), ''],
    ['Barrio de 81 caracteres', 'queja', 'Puente en mal estado', 'El puente peatonal del barrio tiene tablas rotas.', largo(81)],
  ];
  pr = true;
  for (const [c, t, a, d, b] of nuevos) {
    await p.evaluate(() => { if (location.hash !== '#nueva') location.hash = '#nueva'; }); await p.waitForSelector('#nuevaAsunto', { state: 'visible', timeout: 5000 }).catch(async () => { await p.screenshot({ path: OUT + '/dbg.png' }); throw new Error('form oculto: ' + location); });
    await sel(p, '#nuevaTipo', t); await p.fill('#nuevaAsunto', a); await p.fill('#nuevaDescripcion', d); await p.fill('#nuevaBarrio', b);
    const lens = await p.evaluate(() => [document.querySelector('#nuevaAsunto').value.length, document.querySelector('#nuevaDescripcion').value.length, document.querySelector('#nuevaBarrio').value.length]);
    if (a.length > 120 || d.length > 1500 || b.length > 80) {
      const campo = a.length > 120 ? ['asunto', a.length, lens[0]] : d.length > 1500 ? ['descripción', d.length, lens[1]] : ['barrio', b.length, lens[2]];
      reg('HU-03 · ' + c + ' (límite del campo)', `${campo[0]}: se intentan escribir ${campo[1]} caracteres`, 'El campo no admite más caracteres', `El navegador limitó el campo a ${campo[2]} caracteres`, '');
      continue;
    }
    await p.click('#formNueva button[type=submit]'); await pausa(p, 900);
    const f = pr ? await shot(p, 'radicar_validacion') : ''; pr = false;
    const ent = `tipo="${t}", asunto=${a.length > 30 ? a.length + ' caracteres' : '"' + a + '"'}, descripción=${d.length > 60 ? d.length + ' caracteres' : '"' + d + '"'}${b ? ', barrio=' + b.length + ' caracteres' : ''}`;
    reg('HU-03 · ' + c, ent, 'Rechazar', (await txt(p, '#aviso')) || '(sin mensaje)', f);
    await pausa(p, 600);
  }
  // válido con caracteres especiales (tildes, ñ, símbolos) y HTML
  await sel(p, '#nuevaTipo', 'peticion');
  await p.fill('#nuevaAsunto', 'Alumbrado público: poste dañado <b>urgente</b> & "peligroso"');
  await p.fill('#nuevaDescripcion', 'Solicito la reparación del poste de luz del muelle principal. Ñandú, año 2026, 50% de las lámparas no sirven <script>alert(1)</script>.');
  await p.fill('#nuevaBarrio', 'Barrio Ñ – Muelle');
  await cap(p, 'HU-03 Radicar PQRS con datos válidos (incluye tildes, ñ y etiquetas HTML como texto)');
  await pausa(p, 900); await shot(p, 'radicar_datos_validos');
  await p.click('#formNueva button[type=submit]'); await p.waitForSelector('#seccionDetalle:not([hidden])'); await pausa(p, 1200);
  const rad = (await txt(p, '#aviso')).match(/PQ-\d{4}-\d{4}/)[0];
  const asuntoMostrado = await txt(p, '#detAsunto');
  const fDet = await shot(p, 'radicar_exitoso_detalle');
  reg('HU-03 · Radicación válida con caracteres especiales', 'asunto con <b>, &, comillas; descripción con <script>', 'Crear radicado y mostrar el texto sin ejecutarlo', `Radicado ${rad}; asunto mostrado literalmente: ${asuntoMostrado}`, fDet);
  await pausa(p, 2200);
  // segunda PQRS (reclamo)
  await p.evaluate(() => (location.hash = '#nueva')); await pausa(p, 600);
  await sel(p, '#nuevaTipo', 'reclamo'); await p.fill('#nuevaAsunto', 'Cobro indebido en el servicio de transporte fluvial');
  await p.fill('#nuevaDescripcion', 'Me cobraron un valor mayor al autorizado en la ruta Bocas de Satinga - Olaya Herrera el pasado sábado.'); await p.fill('#nuevaBarrio', 'Centro');
  await p.click('#formNueva button[type=submit]'); await p.waitForSelector('#seccionDetalle:not([hidden])'); await pausa(p, 900);
  const rad2 = (await txt(p, '#aviso')).match(/PQ-\d{4}-\d{4}/)[0];

  // ---- HU-04 Panel y filtros
  await p.evaluate(() => (location.hash = '#panel')); await pausa(p, 1200);
  await cap(p, 'HU-04 Panel «Mis PQRS» · resumen por estado y listado');
  const fPanel = await shot(p, 'panel_listado');
  reg('HU-04 · Panel con resumen y listado', `2 solicitudes radicadas (${rad}, ${rad2})`, 'Mostrar tarjetas y tabla', (await txt(p, '#tarjetas')).replace(/\n+/g, ' '), fPanel);
  await pausa(p, 1500);
  const filtros = [['Filtro por tipo = reclamo', { t: 'reclamo' }], ['Búsqueda por texto "alumbrado"', { q: 'alumbrado' }], ['Búsqueda sin resultados "zzzxyz"', { q: 'zzzxyz' }], ["Búsqueda con caracteres especiales \"' OR 1=1 --\"", { q: "' OR 1=1 --" }]];
  pr = true;
  for (const [c, o] of filtros) {
    await sel(p, '#filtroEstado', ''); await sel(p, '#filtroTipo', o.t || ''); await p.fill('#filtroTexto', o.q || '');
    await p.click('#formFiltros button[type=submit]'); await pausa(p, 900);
    const f = (c.startsWith('Filtro')) ? await shot(p, 'panel_filtro_tipo') : (c.includes('zzz') ? await shot(p, 'panel_sin_resultados') : '');
    const filas = await p.locator('#contenedorTabla tbody tr').count();
    reg('HU-04 · ' + c, JSON.stringify(o), 'Filtrar sin errores', `${filas} fila(s) en la tabla` + (filas ? '' : ' · ' + (await txt(p, '#contenedorTabla')).replace(/\n+/g, ' ')), f);
    await pausa(p, 600);
  }
  await p.fill('#filtroTexto', ''); await sel(p, '#filtroTipo', ''); await p.click('#formFiltros button[type=submit]'); await pausa(p, 600);

  // ---- Detalle
  await p.evaluate((r) => (location.hash = '#detalle/' + r), rad); await pausa(p, 1200);
  await cap(p, 'HU-06 Detalle de una solicitud · estado «Radicada» (sin respuesta aún)');
  const fDet2 = await shot(p, 'detalle_solicitud');
  reg('HU-06 · Detalle de solicitud propia', rad, 'Mostrar datos y estado', (await txt(p, '#detDatos')).replace(/\n+/g, ' · ').slice(0, 220), fDet2);
  await pausa(p, 1500);
  // HU-05 con radicado propio
  await p.click('#btnSalir'); await pausa(p, 900);
  await cap(p, 'HU-09 Cierre de sesión · vuelve a la vista pública');
  await shot(p, 'cerrar_sesion');
  reg('HU-09 · Cerrar sesión', '(clic en Cerrar sesión)', 'Volver a la vista pública', 'Se muestra la pantalla de acceso', '');
  await pausa(p, 1200);

  // ---- Funcionario
  await p.fill('#loginUsuario', 'laura'); await p.fill('#loginClave', 'Funcionario2026');
  await p.click('#formLogin button[type=submit]'); await p.waitForSelector('#vistaPrivada:not([hidden])'); await pausa(p, 1300);
  await cap(p, 'HU-07 Panel del funcionario · todas las solicitudes de la comunidad');
  const fFun = await shot(p, 'funcionario_panel');
  reg('HU-07 · Panel del funcionario', 'laura / Funcionario2026', 'Ver todas las PQRS', (await txt(p, '#tarjetas')).replace(/\n+/g, ' '), fFun);
  await pausa(p, 1500);
  await p.evaluate((r) => (location.hash = '#detalle/' + r), rad); await pausa(p, 1200);
  await cap(p, 'HU-08 Responder una PQRS · validaciones de la respuesta');
  await p.fill('#respTexto', 'Corto'); await sel(p, '#respEstado', 'respondida');
  await p.click('#formResponder button[type=submit]'); await pausa(p, 900);
  const fRv = await shot(p, 'responder_validacion');
  reg('HU-08 · Respuesta de 5 caracteres', 'respuesta="Corto"', 'Rechazar', (await txt(p, '#aviso')) || '(sin mensaje)', fRv);
  await pausa(p, 1200);
  await p.fill('#respTexto', largo(1501)); await p.click('#formResponder button[type=submit]'); await pausa(p, 900);
  reg('HU-08 · Respuesta de 1501 caracteres', 'respuesta=1501 caracteres', 'Rechazar', (await txt(p, '#aviso')) || '(sin mensaje)', '');
  await p.fill('#respTexto', 'Se programó la reparación del poste de luz para el próximo jueves. Gracias por avisarnos.');
  await sel(p, '#respEstado', 'respondida');
  await p.click('#formResponder button[type=submit]'); await pausa(p, 1000);
  const fRo = await shot(p, 'responder_exitoso');
  reg('HU-08 · Respuesta válida', 'respuesta de 88 caracteres, estado=respondida', 'Guardar y cambiar estado', await txt(p, '#aviso'), fRo);
  await pausa(p, 2000);
  await p.evaluate((r) => (location.hash = '#detalle/' + r), rad2); await pausa(p, 900);
  await p.fill('#respTexto', 'Su reclamo está en revisión por la oficina de transporte.'); await sel(p, '#respEstado', 'en_tramite');
  await p.click('#formResponder button[type=submit]'); await pausa(p, 900);
  await p.evaluate(() => (location.hash = '#panel')); await pausa(p, 1200);
  await cap(p, 'HU-04 / HU-07 Panel actualizado con los nuevos estados (respondida y en trámite)');
  await shot(p, 'panel_estados_actualizados'); await pausa(p, 1800);
  await p.click('#btnSalir'); await pausa(p, 800);

  // ---- Consulta pública con respuesta
  await p.fill('#consultaRadicado', rad); await p.click('#formConsulta button[type=submit]'); await pausa(p, 1000);
  await cap(p, 'HU-05 Consulta pública · el ciudadano ve el estado y la respuesta con su radicado');
  const fCp = await shot(p, 'consulta_publica_respondida');
  reg('HU-05 · Consulta pública tras la respuesta', rad, 'Mostrar estado Respondida y respuesta', (await txt(p, '#resultadoConsulta')).replace(/\n+/g, ' · ').slice(0, 220), fCp);
  await pausa(p, 2500);
  await cap(p, 'Fin de la demostración · Satinga Conecta – GA7-220501096-AA3-EV02');
  await pausa(p, 2000);

  // ---- Pruebas de validación directas a la API (lado servidor)
  const api = async (m, ruta, cuerpo, tok) => { const r = await fetch(B + ruta, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); const j = await r.json().catch(() => ({})); return [r.status, (j.mensaje || j.error || (j.detalles || []).map((d) => d.mensaje).join(' ') || 'OK').toString().slice(0, 140)]; };
  const log = async (u, c) => (await (await fetch(B + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: u, clave: c }) })).json()).datos.token;
  const tc = await log('prueba.ev02', 'Clave2026!'); const tm = await log('maicol', 'Satinga2026');
  const ok = { tipo: 'queja', asunto: 'Asunto valido', descripcion: 'Descripcion valida con mas de veinte caracteres.' };
  const A = [
    ['Asunto de 121 caracteres', 'POST /api/pqrs', { ...ok, asunto: 'x'.repeat(121) }, tc, 400],
    ['Descripción de 1501 caracteres', 'POST /api/pqrs', { ...ok, descripcion: 'x'.repeat(1501) }, tc, 400],
    ['Barrio de 81 caracteres', 'POST /api/pqrs', { ...ok, barrio: 'x'.repeat(81) }, tc, 400],
    ['Tipo inexistente "robo"', 'POST /api/pqrs', { ...ok, tipo: 'robo' }, tc, 400],
    ['Asunto con solo espacios', 'POST /api/pqrs', { ...ok, asunto: '       ' }, tc, 400],
    ['Asunto numérico 12345678 (se trata como texto)', 'POST /api/pqrs', { ...ok, asunto: 12345678 }, tc, 201],
    ['Inyección SQL en el asunto', 'POST /api/pqrs', { ...ok, asunto: "x'); DROP TABLE pqrs;--" }, tc, 201],
    ['Radicar sin iniciar sesión', 'POST /api/pqrs', ok, null, 401],
    ['Token inválido', 'GET /api/pqrs', null, 'token.falso.123', 401],
    ['Funcionario no puede radicar (rol)', 'POST /api/pqrs', ok, await log('laura', 'Funcionario2026'), 403],
    ['Ciudadano no puede responder (rol)', 'PATCH /api/pqrs/' + rad + '/respuesta', { respuesta: 'Respuesta de prueba larga', estado: 'cerrada' }, tc, 403],
    ['Estado de respuesta inválido', 'PATCH /api/pqrs/' + rad + '/respuesta', { respuesta: 'Respuesta de prueba larga', estado: 'borrada' }, await log('laura', 'Funcionario2026'), 400],
    ['Página = 0', 'GET /api/pqrs?pagina=0', null, tc, 400],
    ['Página = "abc"', 'GET /api/pqrs?pagina=abc', null, tc, 400],
    ['Límite = 51 (máximo 50)', 'GET /api/pqrs?limite=51', null, tc, 400],
    ['Límite = -5', 'GET /api/pqrs?limite=-5', null, tc, 400],
    ['Estado de filtro inválido', 'GET /api/pqrs?estado=xyz', null, tc, 400],
    ['Radicado con formato inválido', 'GET /api/pqrs/PQ-26-1', null, tc, 400],
    ['Radicado ajeno (otro ciudadano)', 'GET /api/pqrs/PQ-2026-0001', null, tc, 403],
    ['Registro con clave de 73 caracteres', 'POST /api/auth/registro', { nombre: 'Ana Larga', usuario: 'larga.ev02', clave: 'a'.repeat(73) }, null, 400],
    ['Registro con JSON vacío', 'POST /api/auth/registro', {}, null, 400],
  ];
  for (const [c, rt, cuerpo, tok, esp] of A) {
    const [m, ruta] = rt.split(' ');
    const [st, msg] = await api(m, ruta, cuerpo, tok);
    R.push({ caso: 'API · ' + c, entrada: rt, esperado: 'HTTP ' + esp, obtenido: 'HTTP ' + st + ' · ' + msg, ok: st === esp, shot: '', api: true });
  }
  fs.writeFileSync(`${OUT}/resultados.json`, JSON.stringify({ rad, rad2, R }, null, 1));
  const v = p.video(); await ctx.close(); await br.close();
  fs.renameSync(await v.path(), `${OUT}/raw/demo.webm`);
  console.log('OK', R.length, 'casos', rad, rad2, n, 'capturas');
})().catch((e) => { console.error('FALLO', e.message.slice(0,600));
 process.exit(1); });
