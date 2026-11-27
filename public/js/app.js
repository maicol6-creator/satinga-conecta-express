/**
 * @file Interfaz web del módulo PQRS (JavaScript sin dependencias).
 * Consume la API REST de Express con fetch. Todo texto que viene del servidor se inserta con
 * `textContent` (nunca con innerHTML) para evitar ataques XSS.
 */
'use strict';

const ETIQUETAS_ESTADO = {
  radicada: ['Radicada', 't-info'],
  en_tramite: ['En trámite', 't-wait'],
  respondida: ['Respondida', 't-ok'],
  cerrada: ['Cerrada', 't-mute'],
};
const ETIQUETAS_TIPO = {
  peticion: 'Petición',
  queja: 'Queja',
  reclamo: 'Reclamo',
  sugerencia: 'Sugerencia',
};
const CLAVE_TOKEN = 'satinga.token';

const estado = { token: null, usuario: null, pagina: 1, paginas: 1 };

/**
 * Atajo para buscar un elemento por su id.
 * @param {string} id - Identificador del elemento.
 * @returns {HTMLElement} Elemento encontrado.
 */
function $(id) {
  return document.getElementById(id);
}

/**
 * Crea un elemento HTML con texto seguro y clases opcionales.
 * @param {string} etiqueta - Nombre de la etiqueta (td, span, p...).
 * @param {string} [texto] - Texto que se mostrará.
 * @param {string} [clases] - Clases CSS separadas por espacio.
 * @returns {HTMLElement} Elemento creado.
 */
function crear(etiqueta, texto = '', clases = '') {
  const el = document.createElement(etiqueta);
  el.textContent = texto;
  if (clases) {
    el.className = clases;
  }
  return el;
}

/**
 * Lee el token guardado en la sesión del navegador (si el navegador lo permite).
 * @returns {string|null} Token o null.
 */
function leerToken() {
  try {
    return sessionStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

/**
 * Guarda u olvida el token de sesión.
 * @param {string|null} token - Token a guardar, o null para borrarlo.
 * @returns {void}
 */
function guardarToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(CLAVE_TOKEN, token);
    } else {
      sessionStorage.removeItem(CLAVE_TOKEN);
    }
  } catch {
    // Sin almacenamiento disponible: la sesión dura solo mientras la página siga abierta.
  }
}

/**
 * Muestra un mensaje en un contenedor de avisos.
 * @param {HTMLElement} el - Contenedor del aviso.
 * @param {string} texto - Mensaje (si es vacío, se oculta).
 * @param {string} [tipo] - ok, error o info.
 * @returns {void}
 */
function mostrarAviso(el, texto, tipo = 'ok') {
  el.hidden = !texto;
  el.className = `aviso ${tipo}`;
  el.textContent = texto;
}

/**
 * Llama a la API y devuelve el JSON. Si responde con error lanza un Error con el mensaje legible.
 * @param {string} ruta - Ruta que empieza por /api.
 * @param {{metodo?:string, cuerpo?:object}} [opciones] - Método HTTP y cuerpo JSON.
 * @returns {Promise<object>} Respuesta JSON del servidor.
 */
async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const cabeceras = { 'Content-Type': 'application/json' };
  if (estado.token) {
    cabeceras.Authorization = `Bearer ${estado.token}`;
  }
  const respuesta = await fetch(ruta, {
    method: metodo,
    headers: cabeceras,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const json = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const detalle = (json.detalles || []).map((d) => d.mensaje).join(' ');
    const error = new Error([json.mensaje, detalle].filter(Boolean).join(' '));
    error.codigoHttp = respuesta.status;
    throw error;
  }
  return json;
}

/**
 * Convierte un formulario en un objeto {nombreCampo: valor}.
 * @param {HTMLFormElement} formulario - Formulario a leer.
 * @returns {object} Datos del formulario.
 */
function datosDe(formulario) {
  return Object.fromEntries(new FormData(formulario).entries());
}

/**
 * Crea la etiqueta de color de un estado.
 * @param {string} valor - Estado (radicada, en_tramite, respondida, cerrada).
 * @returns {HTMLElement} Elemento span con el estilo del estado.
 */
function etiquetaEstado(valor) {
  const [texto, clase] = ETIQUETAS_ESTADO[valor] || [valor, 't-mute'];
  return crear('span', texto, `tag ${clase}`);
}

/**
 * Da formato de fecha y hora local (dd/mm/aaaa hh:mm).
 * @param {string} iso - Fecha en formato ISO.
 * @returns {string} Fecha legible.
 */
function formatearFecha(iso) {
  return iso
    ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })
    : '';
}

/**
 * Indica si el usuario de la sesión pertenece al personal de la Alcaldía.
 * @returns {boolean} true si es funcionario o administrador.
 */
function esPersonal() {
  return estado.usuario.rol !== 'ciudadano';
}

/* ------------------------------------------------------------------ */
/* Vista pública: acceso, registro y consulta por radicado             */
/* ------------------------------------------------------------------ */

/**
 * Cambia entre las pestañas "Iniciar sesión" y "Registrarme".
 * @param {boolean} verLogin - true muestra el login; false el registro.
 * @returns {void}
 */
function cambiarPestana(verLogin) {
  $('formLogin').hidden = !verLogin;
  $('formRegistro').hidden = verLogin;
  $('tabLogin').className = verLogin ? 'btn' : 'btn sec';
  $('tabRegistro').className = verLogin ? 'btn sec' : 'btn';
  $('tabLogin').setAttribute('aria-selected', String(verLogin));
  $('tabRegistro').setAttribute('aria-selected', String(!verLogin));
  mostrarAviso($('avisoAuth'), '');
}

/**
 * Inicia sesión con el formulario de login y entra al panel.
 * @param {SubmitEvent} evento - Evento submit del formulario.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enviarLogin(evento) {
  evento.preventDefault();
  try {
    const { datos } = await api('/api/auth/login', {
      metodo: 'POST',
      cuerpo: datosDe(evento.target),
    });
    estado.token = datos.token;
    estado.usuario = datos.usuario;
    guardarToken(datos.token);
    evento.target.reset();
    mostrarPrivada();
  } catch (error) {
    mostrarAviso($('avisoAuth'), error.message, 'error');
  }
}

/**
 * Registra un ciudadano nuevo y lo invita a iniciar sesión.
 * @param {SubmitEvent} evento - Evento submit del formulario.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enviarRegistro(evento) {
  evento.preventDefault();
  try {
    await api('/api/auth/registro', { metodo: 'POST', cuerpo: datosDe(evento.target) });
    evento.target.reset();
    cambiarPestana(true);
    mostrarAviso($('avisoAuth'), 'Cuenta creada. Ya puedes iniciar sesión.', 'ok');
  } catch (error) {
    mostrarAviso($('avisoAuth'), error.message, 'error');
  }
}

/**
 * Consulta el estado público de un radicado (sin iniciar sesión).
 * @param {SubmitEvent} evento - Evento submit del formulario.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enviarConsulta(evento) {
  evento.preventDefault();
  const salida = $('resultadoConsulta');
  const radicado = $('consultaRadicado').value.trim().toUpperCase();
  salida.replaceChildren();
  try {
    const { datos } = await api(`/api/consulta/${encodeURIComponent(radicado)}`);
    const caja = crear('div', '', 'aviso info');
    caja.append(
      crear('b', datos.radicado),
      ` · ${ETIQUETAS_TIPO[datos.tipo]} · `,
      etiquetaEstado(datos.estado),
      ` · Radicada el ${formatearFecha(datos.creadaEn)}`,
    );
    salida.append(caja);
  } catch (error) {
    salida.append(crear('div', error.message, 'aviso error'));
  }
}

/* ------------------------------------------------------------------ */
/* Vista privada: panel, radicación y detalle                          */
/* ------------------------------------------------------------------ */

/**
 * Pinta las tarjetas con el total y el conteo por estado.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function cargarResumen() {
  const { datos } = await api('/api/pqrs/resumen');
  const contenedor = $('tarjetas');
  contenedor.replaceChildren();
  const tarjetas = [[esPersonal() ? 'PQRS en la plataforma' : 'Mis PQRS radicadas', datos.total]];
  Object.entries(datos.porEstado).forEach(([clave, cantidad]) => {
    tarjetas.push([ETIQUETAS_ESTADO[clave][0], cantidad]);
  });
  tarjetas.forEach(([etiqueta, numero]) => {
    const tarjeta = crear('div', '', 'card kpi');
    tarjeta.append(crear('b', String(numero)), crear('span', etiqueta));
    contenedor.append(tarjeta);
  });
}

/**
 * Pinta la tabla de PQRS con los resultados de la API.
 * @param {object[]} filas - PQRS a mostrar.
 * @returns {void}
 */
function pintarTabla(filas) {
  const contenedor = $('contenedorTabla');
  contenedor.replaceChildren();
  if (filas.length === 0) {
    contenedor.append(crear('p', 'No hay PQRS para mostrar.', 'empty'));
    return;
  }
  const tabla = crear('table');
  const cabecera = tabla.createTHead().insertRow();
  ['Radicado', 'Tipo', 'Asunto', esPersonal() ? 'Ciudadano' : 'Barrio', 'Fecha', 'Estado'].forEach(
    (t) => {
      const th = crear('th', t);
      th.scope = 'col';
      cabecera.append(th);
    },
  );
  const cuerpo = tabla.createTBody();
  filas.forEach((p) => {
    const fila = cuerpo.insertRow();
    fila.className = 'fila';
    fila.tabIndex = 0;
    const abrir = () => {
      window.location.hash = `#detalle/${p.radicado}`;
    };
    fila.addEventListener('click', abrir);
    fila.addEventListener('keydown', (e) => e.key === 'Enter' && abrir());
    fila.insertCell().append(crear('b', p.radicado));
    fila.insertCell().textContent = ETIQUETAS_TIPO[p.tipo];
    fila.insertCell().textContent = p.asunto;
    fila.insertCell().textContent = esPersonal() ? p.ciudadano : p.barrio || '—';
    fila.insertCell().textContent = formatearFecha(p.creadaEn);
    fila.insertCell().append(etiquetaEstado(p.estado));
  });
  contenedor.append(tabla);
}

/**
 * Consulta la API con los filtros actuales y actualiza tabla y paginación.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function cargarListado() {
  const filtros = datosDe($('formFiltros'));
  const parametros = new URLSearchParams({ pagina: estado.pagina, limite: 8 });
  Object.entries(filtros).forEach(([clave, valor]) => valor && parametros.set(clave, valor));
  const respuesta = await api(`/api/pqrs?${parametros}`);
  pintarTabla(respuesta.datos);
  estado.paginas = Math.max(respuesta.paginacion.paginas, 1);
  $('textoPagina').textContent =
    `Página ${estado.pagina} de ${estado.paginas} (${respuesta.paginacion.total} resultados)`;
  $('btnAnterior').disabled = estado.pagina <= 1;
  $('btnSiguiente').disabled = estado.pagina >= estado.paginas;
}

/**
 * Muestra solo una de las secciones de la vista privada.
 * @param {string} cual - panel, nueva o detalle.
 * @returns {void}
 */
function mostrarSeccion(cual) {
  ['panel', 'nueva', 'detalle'].forEach((nombre) => {
    $(`seccion${nombre[0].toUpperCase()}${nombre.slice(1)}`).hidden = nombre !== cual;
  });
  $('navPanel').className = cual === 'nueva' ? '' : 'cur';
  $('navNueva').className = cual === 'nueva' ? 'cur' : '';
  $('migaTitulo').textContent = { panel: 'Mi panel', nueva: 'Radicar PQRS', detalle: 'Detalle' }[
    cual
  ];
}

/**
 * Carga y pinta el detalle de una PQRS (y el formulario de respuesta para el personal).
 * @param {string} radicado - Número de radicado.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function mostrarDetalle(radicado) {
  const { datos: p } = await api(`/api/pqrs/${encodeURIComponent(radicado)}`);
  $('detAsunto').textContent = p.asunto;
  const sub = $('detSub');
  sub.replaceChildren(
    etiquetaEstado(p.estado),
    ` ${ETIQUETAS_TIPO[p.tipo]} · Radicado `,
    crear('b', p.radicado),
  );
  const datosDetalle = $('detDatos');
  datosDetalle.replaceChildren();
  [
    ['Fecha', formatearFecha(p.creadaEn)],
    ['Ciudadano', p.ciudadano],
    ['Barrio / sector', p.barrio],
    ['Descripción', p.descripcion],
  ]
    .filter(([, valor]) => valor)
    .forEach(([nombre, valor]) => {
      datosDetalle.append(
        crear('dt', nombre),
        crear('dd', valor, nombre === 'Descripción' ? 'texto' : ''),
      );
    });
  const caja = $('detRespuesta');
  caja.replaceChildren();
  if (p.respuesta) {
    caja.append(
      crear('p', p.respuesta, 'texto'),
      crear(
        'p',
        `Respondida por ${p.respondidaPor} el ${formatearFecha(p.respondidaEn)}`,
        'form-note',
      ),
    );
  } else {
    caja.append(crear('p', 'Aún no hay respuesta. Un funcionario la registrará aquí.', 'empty'));
  }
  $('cajaGestion').hidden = !esPersonal();
  $('formResponder').dataset.radicado = p.radicado;
  $('respTexto').value = p.respuesta || '';
  mostrarSeccion('detalle');
}

/**
 * Radica una PQRS nueva con los datos del formulario.
 * @param {SubmitEvent} evento - Evento submit del formulario.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enviarNueva(evento) {
  evento.preventDefault();
  try {
    const { datos } = await api('/api/pqrs', { metodo: 'POST', cuerpo: datosDe(evento.target) });
    evento.target.reset();
    mostrarAviso($('aviso'), `Tu solicitud fue radicada con el número ${datos.radicado}.`, 'ok');
    window.location.hash = `#detalle/${datos.radicado}`;
  } catch (error) {
    mostrarAviso($('aviso'), error.message, 'error');
  }
}

/**
 * Guarda la respuesta del funcionario sobre la PQRS abierta.
 * @param {SubmitEvent} evento - Evento submit del formulario.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enviarRespuesta(evento) {
  evento.preventDefault();
  const radicado = evento.target.dataset.radicado;
  try {
    await api(`/api/pqrs/${encodeURIComponent(radicado)}/respuesta`, {
      metodo: 'PATCH',
      cuerpo: datosDe(evento.target),
    });
    mostrarAviso($('aviso'), `Respuesta registrada para ${radicado}.`, 'ok');
    await mostrarDetalle(radicado);
  } catch (error) {
    mostrarAviso($('aviso'), error.message, 'error');
  }
}

/**
 * Enruta según el hash de la URL (#panel, #nueva, #detalle/PQ-2026-0001).
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function enrutar() {
  if (!estado.usuario) {
    return;
  }
  const [ruta, parametro] = window.location.hash.replace('#', '').split('/');
  try {
    if (ruta === 'nueva' && !esPersonal()) {
      mostrarSeccion('nueva');
    } else if (ruta === 'detalle' && parametro) {
      await mostrarDetalle(parametro);
    } else {
      mostrarSeccion('panel');
      await Promise.all([cargarResumen(), cargarListado()]);
    }
  } catch (error) {
    mostrarAviso($('aviso'), error.message, 'error');
    mostrarSeccion('panel');
  }
}

/**
 * Cambia a la vista privada, ajusta el menú según el rol y carga la pantalla actual.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function mostrarPrivada() {
  $('vistaPublica').hidden = true;
  $('vistaPrivada').hidden = false;
  $('nombreUsuario').textContent = estado.usuario.nombre;
  $('avatar').textContent = estado.usuario.nombre.charAt(0).toUpperCase();
  const personal = esPersonal();
  $('navNueva').hidden = personal;
  $('btnIrNueva').hidden = personal;
  $('tituloPanel').textContent = personal ? 'Todas las PQRS' : 'Mis PQRS';
  $('subPanel').textContent = personal
    ? 'Solicitudes radicadas por la comunidad.'
    : 'Solicitudes que has radicado y su estado.';
  mostrarAviso($('aviso'), '');
  await enrutar();
}

/**
 * Cierra la sesión y vuelve a la pantalla de acceso.
 * @returns {void}
 */
function salir() {
  estado.token = null;
  estado.usuario = null;
  guardarToken(null);
  window.location.hash = '';
  $('vistaPrivada').hidden = true;
  $('vistaPublica').hidden = false;
}

/**
 * Conecta los eventos de la página y recupera la sesión si el token sigue vigente.
 * @returns {Promise<void>} Promesa resuelta al terminar.
 */
async function iniciar() {
  $('tabLogin').addEventListener('click', () => cambiarPestana(true));
  $('tabRegistro').addEventListener('click', () => cambiarPestana(false));
  $('formLogin').addEventListener('submit', enviarLogin);
  $('formRegistro').addEventListener('submit', enviarRegistro);
  $('formConsulta').addEventListener('submit', enviarConsulta);
  $('formNueva').addEventListener('submit', enviarNueva);
  $('formResponder').addEventListener('submit', enviarRespuesta);
  $('btnSalir').addEventListener('click', salir);
  $('formFiltros').addEventListener('submit', (e) => {
    e.preventDefault();
    estado.pagina = 1;
    cargarListado().catch((error) => mostrarAviso($('aviso'), error.message, 'error'));
  });
  $('btnAnterior').addEventListener('click', () => {
    estado.pagina -= 1;
    cargarListado();
  });
  $('btnSiguiente').addEventListener('click', () => {
    estado.pagina += 1;
    cargarListado();
  });
  window.addEventListener('hashchange', enrutar);

  // Menú lateral en celular.
  const boton = document.querySelector('.side-toggle');
  boton.addEventListener('click', () => {
    const abierto = $('sideLinks').classList.toggle('open');
    boton.setAttribute('aria-expanded', String(abierto));
  });

  // Recuperar la sesión si el navegador conserva un token válido.
  estado.token = leerToken();
  if (estado.token) {
    try {
      estado.usuario = (await api('/api/auth/perfil')).datos;
      await mostrarPrivada();
    } catch {
      salir();
    }
  }
}

iniciar();
