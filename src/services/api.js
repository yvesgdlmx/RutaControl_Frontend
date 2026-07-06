function obtenerUrlApi() {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL
  }

  const { origin, protocol, hostname } = window.location
  const esLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'
  const esIpLocal = /^(10|172\.(1[6-9]|2\d|3[0-1])|192\.168)\./.test(hostname)

  if (esLocalhost || esIpLocal) {
    return `${protocol}//${hostname}:4000/api`
  }

  return `${origin}/api`
}

const urlApi = obtenerUrlApi()

function obtenerToken() {
  return localStorage.getItem('rutacontrol_token')
}

async function solicitarApi(ruta, opciones = {}) {
  const token = obtenerToken()
  const { headers: encabezados = {}, ...opcionesFetch } = opciones
  const respuesta = await fetch(`${urlApi}${ruta}`, {
    ...opcionesFetch,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...encabezados,
    },
  })

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}))
    throw new Error(error.msg || `Error ${respuesta.status}`)
  }

  return respuesta.json()
}

function prepararOpciones(metodo, datos) {
  return {
    method: metodo,
    body: JSON.stringify(datos),
  }
}

export function obtenerPedidosApi() {
  return solicitarApi('/pedidos')
}

export function iniciarSesionApi(credenciales) {
  return solicitarApi('/auth/login', prepararOpciones('POST', credenciales))
}

export function obtenerPerfilApi() {
  return solicitarApi('/auth/perfil')
}

export function obtenerPedidosChoferApi(tokenChofer, ubicacion) {
  const latitude = Number(ubicacion?.latitude)
  const longitude = Number(ubicacion?.longitude)
  const parametros = Number.isFinite(latitude) && Number.isFinite(longitude)
    ? `?latitud=${encodeURIComponent(ubicacion.latitude)}&longitud=${encodeURIComponent(ubicacion.longitude)}`
    : ''

  return solicitarApi(`/seguimiento/chofer/pedidos${parametros}`, {
    headers: { Authorization: `Bearer ${tokenChofer}` },
  })
}

export function activarPedidoChoferApi(id, tokenChofer) {
  return solicitarApi(`/seguimiento/chofer/pedidos/${id}/activar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenChofer}` },
  })
}

export function marcarLlegadaPedidoChoferApi(id, tokenChofer) {
  return solicitarApi(`/seguimiento/chofer/pedidos/${id}/llegada`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenChofer}` },
  })
}

export function finalizarPedidoChoferApi(id, tokenChofer) {
  return solicitarApi(`/seguimiento/chofer/pedidos/${id}/finalizar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenChofer}` },
  })
}

export function buscarUbicacionesApi(textoBusqueda) {
  return solicitarApi(`/geocodificacion/buscar?q=${encodeURIComponent(textoBusqueda)}`)
}

export async function buscarRutaSugeridaApi(origen, destino, signal, tokenPersonalizado) {
  const normalizarPuntoRuta = (punto) => {
    if (Array.isArray(punto)) return punto
    return [punto.latitud ?? punto.latitude, punto.longitud ?? punto.longitude]
  }
  const datos = await solicitarApi('/ruteo/sugerida', {
    method: 'POST',
    body: JSON.stringify({
      origen: normalizarPuntoRuta(origen),
      destino: normalizarPuntoRuta(destino),
    }),
    signal,
    ...(tokenPersonalizado ? { headers: { Authorization: `Bearer ${tokenPersonalizado}` } } : {}),
  })

  return datos.ruta
}

export function obtenerOrigenesApi() {
  return solicitarApi('/origenes')
}

export function obtenerDestinosApi() {
  return solicitarApi('/destinos')
}

export function crearDestinoApi(destino) {
  return solicitarApi('/destinos', prepararOpciones('POST', destino))
}

export function actualizarDestinoApi(id, destino) {
  return solicitarApi(`/destinos/${id}`, prepararOpciones('PUT', destino))
}

export function eliminarDestinoApi(id) {
  return solicitarApi(`/destinos/${id}`, { method: 'DELETE' })
}

export function crearOrigenApi(origen) {
  return solicitarApi('/origenes', prepararOpciones('POST', origen))
}

export function actualizarOrigenApi(id, origen) {
  return solicitarApi(`/origenes/${id}`, prepararOpciones('PUT', origen))
}

export function eliminarOrigenApi(id) {
  return solicitarApi(`/origenes/${id}`, { method: 'DELETE' })
}

export function obtenerRutasApi() {
  return solicitarApi('/rutas')
}

export function obtenerChoferesApi() {
  return solicitarApi('/choferes')
}

export function obtenerResumenApi() {
  return solicitarApi('/tablero/resumen')
}

export function obtenerReportesApi(filtros = {}) {
  const parametros = new URLSearchParams()

  if (filtros.anio) parametros.set('anio', filtros.anio)
  if (filtros.semana) parametros.set('semana', filtros.semana)

  return solicitarApi(`/reportes${parametros.toString() ? `?${parametros.toString()}` : ''}`)
}

export function obtenerUsuariosApi() {
  return solicitarApi('/usuarios')
}

export function crearUsuarioApi(usuario) {
  return solicitarApi('/usuarios', prepararOpciones('POST', usuario))
}

export function actualizarUsuarioApi(id, usuario) {
  return solicitarApi(`/usuarios/${id}`, prepararOpciones('PUT', usuario))
}

export function eliminarUsuarioApi(id) {
  return solicitarApi(`/usuarios/${id}`, { method: 'DELETE' })
}

export function obtenerConfiguracionApi() {
  return solicitarApi('/configuracion')
}

export function actualizarConfiguracionApi(id, valor) {
  return solicitarApi(`/configuracion/${id}`, prepararOpciones('PUT', { valor }))
}
