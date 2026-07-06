import { CheckCircle2, ChevronRight, ClipboardList, Home, LocateFixed, LockKeyhole, LogOut, Mail, MapPinned, MapPin, Navigation, PackageCheck, Power, Radio, RefreshCw, Send, Sparkles, Timer, Truck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { activarPedidoChoferApi, buscarRutaSugeridaApi, finalizarPedidoChoferApi, iniciarSesionApi, marcarLlegadaPedidoChoferApi, obtenerPedidosChoferApi } from '../services/api'
import { socket } from '../services/trackingSocket'

const credencialesIniciales = {
  correo: '',
  password: ''
}

function obtenerSesionChoferInicial() {
  try {
    const token = localStorage.getItem('rutacontrol_chofer_token')
    const usuario = JSON.parse(localStorage.getItem('rutacontrol_chofer_usuario') || 'null')

    if (!token || !usuario) {
      return { token: '', usuario: null }
    }

    return { token, usuario }
  } catch {
    return { token: '', usuario: null }
  }
}

function formatearCoordenada(value) {
  return Number.isFinite(value) ? value.toFixed(6) : 'Sin dato'
}

function formatearDistancia(value) {
  const metros = Number(value)

  if (!Number.isFinite(metros)) {
    return 'Sin ubicacion'
  }

  if (metros >= 1000) {
    return `${(metros / 1000).toFixed(1)} km`
  }

  return `${Math.round(metros)} m`
}

function formatearDuracion(value) {
  const segundos = Number(value)

  if (!Number.isFinite(segundos)) {
    return 'Sin ETA'
  }

  const minutos = Math.max(1, Math.round(segundos / 60))

  if (minutos >= 60) {
    const horas = Math.floor(minutos / 60)
    const minutosRestantes = minutos % 60
    return `${horas} h ${minutosRestantes} min`
  }

  return `${minutos} min`
}

function formatearHora(value) {
  if (!value) {
    return 'Sin hora'
  }

  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function obtenerSaludo() {
  const hora = new Date().getHours()

  if (hora < 12) return 'Buenos dias'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

function obtenerEstadoOperativo(rastreoActivo, pedidoActivo, llegadaRegistrada) {
  if (!rastreoActivo) return 'Fuera de linea'
  if (llegadaRegistrada) return 'En sitio'
  if (pedidoActivo) return 'En camino'
  return 'Disponible'
}

function obtenerSiguientePaso(rastreoActivo, pedidoActivo, llegadaRegistrada) {
  if (!rastreoActivo) {
    return 'Inicia el rastreo para que administracion pueda ver tu ubicacion.'
  }

  if (!pedidoActivo) {
    return 'Selecciona un pedido asignado para comenzar la ruta.'
  }

  if (!llegadaRegistrada) {
    return 'Cuando llegues al destino, registra la llegada.'
  }

  return 'Al salir del lugar, finaliza el pedido para cerrar el tiempo en sitio.'
}

function notificarDetencionRastreo(token) {
  if (token) {
    socket.emit('driver:stop', { token })
  }
}

function obtenerPedidoActivoInicial() {
  try {
    return JSON.parse(localStorage.getItem('rutacontrol_chofer_pedido_activo') || 'null')
  } catch {
    return null
  }
}

function normalizarPedidoChofer(pedido) {
  return {
    ...pedido,
    destinoLatitud: pedido.destinoLatitud == null ? null : Number(pedido.destinoLatitud),
    destinoLongitud: pedido.destinoLongitud == null ? null : Number(pedido.destinoLongitud),
    distanciaMetros: pedido.distanciaMetros == null ? null : Number(pedido.distanciaMetros),
  }
}

function esPedidoActivo(pedido) {
  return ['En camino', 'En sitio'].includes(pedido?.estado)
}

function AjustarMiniMapa({ posicion }) {
  const map = useMap()

  useEffect(() => {
    const idAjuste = setTimeout(() => {
      map.invalidateSize()
      map.setView(posicion, 15, { animate: false })
    }, 80)

    return () => clearTimeout(idAjuste)
  }, [map, posicion])

  return null
}

function AjustarMapaRuta({ posicionChofer, posicionDestino, solicitudCentrado }) {
  const map = useMap()
  const destinoAjustadoRef = useRef('')
  const posicionChoferRef = useRef(posicionChofer)

  useEffect(() => {
    posicionChoferRef.current = posicionChofer
  }, [posicionChofer])

  useEffect(() => {
    const claveDestino = posicionDestino ? posicionDestino.join(',') : 'sin-destino'

    if (destinoAjustadoRef.current === claveDestino) {
      return undefined
    }

    destinoAjustadoRef.current = claveDestino
    const idAjuste = setTimeout(() => {
      map.invalidateSize()

      if (!posicionChofer && posicionDestino) {
        map.setView(posicionDestino, 15, { animate: false })
        return
      }

      if (posicionChofer && posicionDestino) {
        map.fitBounds([posicionChofer, posicionDestino], { padding: [42, 42], animate: false })
        return
      }

      if (posicionChofer) {
        map.setView(posicionChofer, 16, { animate: false })
      }
    }, 100)

    return () => clearTimeout(idAjuste)
  }, [map, posicionChofer, posicionDestino])

  useEffect(() => {
    if (solicitudCentrado > 0 && posicionChoferRef.current) {
      map.setView(posicionChoferRef.current, 17, { animate: true })
    }
  }, [map, solicitudCentrado])

  return null
}

function MapaRutaActiva({ pedido, ubicacion, rutaSugerida, solicitudCentrado, onCentrar }) {
  const latitudDestino = Number(pedido?.destinoLatitud)
  const longitudDestino = Number(pedido?.destinoLongitud)
  const latitudChofer = Number(ubicacion?.latitude)
  const longitudChofer = Number(ubicacion?.longitude)
  const posicionDestino = Number.isFinite(latitudDestino) && Number.isFinite(longitudDestino)
    ? [latitudDestino, longitudDestino]
    : null
  const posicionChofer = Number.isFinite(latitudChofer) && Number.isFinite(longitudChofer)
    ? [latitudChofer, longitudChofer]
    : null
  const centro = posicionChofer ?? posicionDestino ?? [20.7236, -103.3848]

  return (
    <div className="relative h-full overflow-hidden rounded-[28px] border border-[#d8e1ec] bg-[#eef4fa]">
      <MapContainer center={centro} zoom={15} scrollWheelZoom className="h-full w-full" zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <AjustarMapaRuta posicionChofer={posicionChofer} posicionDestino={posicionDestino} solicitudCentrado={solicitudCentrado} />
        {rutaSugerida?.puntos?.length > 1 && (
          <Polyline positions={rutaSugerida.puntos} pathOptions={{ color: '#0076bd', weight: 6, opacity: 0.9 }} />
        )}
        {!rutaSugerida && posicionChofer && posicionDestino && (
          <Polyline positions={[posicionChofer, posicionDestino]} pathOptions={{ color: '#0076bd', dashArray: '8 10', weight: 4, opacity: 0.7 }} />
        )}
        {posicionChofer && (
          <CircleMarker center={posicionChofer} pathOptions={{ color: '#ffffff', fillColor: '#0076bd', fillOpacity: 1, weight: 4 }} radius={10}>
            <Tooltip direction="top" offset={[0, -10]} permanent>
              Tu ubicacion
            </Tooltip>
          </CircleMarker>
        )}
        {posicionDestino && (
          <CircleMarker center={posicionDestino} pathOptions={{ color: '#ffffff', fillColor: '#d91f4c', fillOpacity: 0.95, weight: 4 }} radius={10}>
            <Tooltip direction="top" offset={[0, -10]} permanent>
              Destino
            </Tooltip>
          </CircleMarker>
        )}
      </MapContainer>

      <button
        className="absolute right-3 top-3 z-[500] rounded-full bg-white px-3 py-2 text-xs font-bold text-[#334155] shadow-[0_10px_22px_rgba(15,23,42,0.18)]"
        type="button"
        onClick={onCentrar}
      >
        Centrar
      </button>
    </div>
  )
}

function MiniMapaPedido({ pedido }) {
  const latitud = Number(pedido?.destinoLatitud)
  const longitud = Number(pedido?.destinoLongitud)

  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
    return null
  }

  const posicion = [latitud, longitud]

  return (
    <div className="mt-4 overflow-hidden rounded-[24px] border border-white/10 bg-white/8">
      <div className="flex items-center justify-between px-4 py-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">Mapa del destino</p>
          <p className="mt-1 text-sm font-semibold text-white/85">{pedido.destino || 'Destino sin nombre'}</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white">
          <MapPinned size={16} />
        </span>
      </div>
      <div className="h-64">
        <MapContainer center={posicion} zoom={15} scrollWheelZoom={false} dragging={false} doubleClickZoom={false} zoomControl={false} attributionControl={false} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AjustarMiniMapa posicion={posicion} />
          <CircleMarker center={posicion} pathOptions={{ color: '#d91f4c', fillColor: '#d91f4c', fillOpacity: 0.95, weight: 3 }} radius={8}>
            <Tooltip direction="top" offset={[0, -10]} permanent>
              Destino
            </Tooltip>
          </CircleMarker>
        </MapContainer>
      </div>
    </div>
  )
}

function RastreoChofer() {
  const sesionInicial = obtenerSesionChoferInicial()
  const idObservadorRef = useRef(null)
  const rastreoActivoRef = useRef(false)
  const ultimaUbicacionRef = useRef(null)
  const [tokenChofer, setTokenChofer] = useState(sesionInicial.token)
  const [chofer, setChofer] = useState(sesionInicial.usuario)
  const [credenciales, setCredenciales] = useState(credencialesIniciales)
  const [pedidosChofer, setPedidosChofer] = useState([])
  const [pedidoActivo, setPedidoActivo] = useState(obtenerPedidoActivoInicial)
  const [rastreoActivo, setRastreoActivo] = useState(false)
  const [estadoConexion, setEstadoConexion] = useState('Desconectado')
  const [ultimaUbicacion, setUltimaUbicacion] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [cargandoPedidos, setCargandoPedidos] = useState(false)
  const [registrandoLlegada, setRegistrandoLlegada] = useState(false)
  const [finalizandoPedido, setFinalizandoPedido] = useState(false)
  const [seccionActiva, setSeccionActiva] = useState('operacion')
  const [rutaSugerida, setRutaSugerida] = useState(null)
  const [cargandoRuta, setCargandoRuta] = useState(false)
  const [solicitudCentradoRuta, setSolicitudCentradoRuta] = useState(0)

  const puedeRastrear = useMemo(() => 'geolocation' in navigator, [])
  const sesionActiva = Boolean(tokenChofer && chofer?.rol === 'chofer')
  const pedidoRecomendado = pedidosChofer.find((pedido) => pedido.recomendado)
  const pedidosNoActivos = pedidosChofer.filter((pedido) => !esPedidoActivo(pedido) && pedido.id !== pedidoRecomendado?.id)
  const llegadaRegistrada = pedidoActivo?.estado === 'En sitio' || Boolean(pedidoActivo?.estanciaActiva)
  const estadoOperativo = obtenerEstadoOperativo(rastreoActivo, pedidoActivo, llegadaRegistrada)
  const horaLlegada = pedidoActivo?.estanciaActiva?.llegadaAt
  const totalPedidosDisponibles = pedidosChofer.filter((pedido) => !esPedidoActivo(pedido)).length
  const destinoPedidoActivo = useMemo(() => {
    const latitud = Number(pedidoActivo?.destinoLatitud)
    const longitud = Number(pedidoActivo?.destinoLongitud)

    if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
      return null
    }

    return { latitud, longitud }
  }, [pedidoActivo])
  const ubicacionActualRuta = useMemo(() => {
    const latitud = Number(ultimaUbicacion?.latitude)
    const longitud = Number(ultimaUbicacion?.longitude)

    if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
      return null
    }

    return { latitud, longitud }
  }, [ultimaUbicacion])
  const rutaActivaVisible = destinoPedidoActivo && ubicacionActualRuta ? rutaSugerida : null

  const cargarPedidosChofer = useCallback(async () => {
    try {
      setCargandoPedidos(true)
      const datos = await obtenerPedidosChoferApi(tokenChofer, ultimaUbicacionRef.current)
      const pedidos = datos.pedidos.map(normalizarPedidoChofer)
      const pedidoEnCurso = pedidos.find(esPedidoActivo)

      setPedidosChofer(pedidos)

      if (pedidoEnCurso) {
        setPedidoActivo(pedidoEnCurso)
        localStorage.setItem('rutacontrol_chofer_pedido_activo', JSON.stringify(pedidoEnCurso))
      } else {
        setPedidoActivo(null)
        localStorage.removeItem('rutacontrol_chofer_pedido_activo')
      }
    } catch (pedidoError) {
      setError(pedidoError.message || 'No se pudieron cargar tus pedidos.')
    } finally {
      setCargandoPedidos(false)
    }
  }, [tokenChofer])

  useEffect(() => {
    if (!sesionActiva) {
      return undefined
    }

    socket.connect()
    socket.emit('driver:join', { token: tokenChofer })

    function handleConnect() {
      setEstadoConexion('Conectado')
      socket.emit('driver:join', { token: tokenChofer })
    }

    function handleDisconnect() {
      setEstadoConexion('Desconectado')
    }

    function handleDriverError(datosUbicacion) {
      setError(datosUbicacion.message)
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('driver:error', handleDriverError)

    return () => {
      rastreoActivoRef.current = false
      notificarDetencionRastreo(tokenChofer)

      if (idObservadorRef.current !== null) {
        navigator.geolocation.clearWatch(idObservadorRef.current)
      }

      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('driver:error', handleDriverError)
    }
  }, [sesionActiva, tokenChofer])

  useEffect(() => {
    if (!sesionActiva) {
      return
    }

    const idCargaPedidos = setTimeout(cargarPedidosChofer, 0)

    return () => clearTimeout(idCargaPedidos)
  }, [cargarPedidosChofer, sesionActiva])

  useEffect(() => {
    if (!destinoPedidoActivo || !ubicacionActualRuta || !tokenChofer) {
      return undefined
    }

    const controlador = new AbortController()

    async function cargarRutaActiva() {
      try {
        setCargandoRuta(true)
        const ruta = await buscarRutaSugeridaApi(ubicacionActualRuta, destinoPedidoActivo, controlador.signal, tokenChofer)
        setRutaSugerida(ruta)
      } catch (rutaError) {
        if (rutaError.name !== 'AbortError') {
          setRutaSugerida(null)
        }
      } finally {
        setCargandoRuta(false)
      }
    }

    const idCargaRuta = setTimeout(cargarRutaActiva, 350)

    return () => {
      clearTimeout(idCargaRuta)
      controlador.abort()
    }
  }, [destinoPedidoActivo, tokenChofer, ubicacionActualRuta])

  const handleChange = (evento) => {
    const { name, value } = evento.target
    setCredenciales((actuales) => ({ ...actuales, [name]: value }))
    setError('')
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    try {
      setCargando(true)
      setError('')
      const datos = await iniciarSesionApi(credenciales)

      if (datos.usuario.rol !== 'chofer') {
        setError('Este acceso es solo para choferes.')
        return
      }

      localStorage.setItem('rutacontrol_chofer_token', datos.token)
      localStorage.setItem('rutacontrol_chofer_usuario', JSON.stringify(datos.usuario))
      setTokenChofer(datos.token)
      setChofer(datos.usuario)
      setCredenciales(credencialesIniciales)
    } catch (authError) {
      setError(authError.message || 'No se pudo iniciar sesion.')
    } finally {
      setCargando(false)
    }
  }

  async function activarPedido(pedido) {
    if (!rastreoActivo) {
      setError('Primero inicia el rastreo y despues activa el pedido.')
      return
    }

    if (pedidoActivo && pedidoActivo.id !== pedido.id) {
      setError('Finaliza el pedido activo antes de iniciar otro.')
      return
    }

    try {
      setCargandoPedidos(true)
      setError('')
      const datos = await activarPedidoChoferApi(pedido.id, tokenChofer)
      const pedidoActualizado = normalizarPedidoChofer(datos.pedido)

      setPedidoActivo(pedidoActualizado)
      setSeccionActiva('ruta')
      localStorage.setItem('rutacontrol_chofer_pedido_activo', JSON.stringify(pedidoActualizado))
      await cargarPedidosChofer()
    } catch (pedidoError) {
      setError(pedidoError.message || 'No se pudo activar el pedido.')
    } finally {
      setCargandoPedidos(false)
    }
  }

  async function marcarLlegada() {
    if (!pedidoActivo) {
      setError('Primero activa un pedido.')
      return
    }

    try {
      setRegistrandoLlegada(true)
      setError('')
      const datos = await marcarLlegadaPedidoChoferApi(pedidoActivo.id, tokenChofer)
      const pedidoConLlegada = {
        ...pedidoActivo,
        estado: 'En sitio',
        estanciaActiva: datos.estancia
      }

      setPedidoActivo(pedidoConLlegada)
      localStorage.setItem('rutacontrol_chofer_pedido_activo', JSON.stringify(pedidoConLlegada))
      await cargarPedidosChofer()
    } catch (llegadaError) {
      setError(llegadaError.message || 'No se pudo registrar la llegada.')
    } finally {
      setRegistrandoLlegada(false)
    }
  }

  async function finalizarPedido() {
    if (!pedidoActivo) {
      setError('Primero activa un pedido.')
      return
    }

    if (!llegadaRegistrada) {
      setError('Primero marca que ya llegaste al destino.')
      return
    }

    try {
      setFinalizandoPedido(true)
      setError('')
      await finalizarPedidoChoferApi(pedidoActivo.id, tokenChofer)
      setPedidoActivo(null)
      localStorage.removeItem('rutacontrol_chofer_pedido_activo')
      await cargarPedidosChofer()
    } catch (finalizarError) {
      setError(finalizarError.message || 'No se pudo finalizar el pedido.')
    } finally {
      setFinalizandoPedido(false)
    }
  }

  function emitirUbicacion(posicion) {
    if (!rastreoActivoRef.current) {
      return
    }

    const yaTeniaUbicacion = Boolean(ultimaUbicacionRef.current)
    const datosUbicacion = {
      token: tokenChofer,
      pedidoId: pedidoActivo?.id,
      latitude: posicion.coords.latitude,
      longitude: posicion.coords.longitude,
      accuracy: posicion.coords.accuracy,
      speed: posicion.coords.speed,
      heading: posicion.coords.heading,
      timestamp: new Date(posicion.timestamp).toISOString(),
    }

    setUltimaUbicacion(datosUbicacion)
    ultimaUbicacionRef.current = datosUbicacion
    socket.emit('driver:location', datosUbicacion)

    if (!yaTeniaUbicacion) {
      setTimeout(cargarPedidosChofer, 0)
    }
  }

  function iniciarRastreo() {
    setError('')

    if (!puedeRastrear) {
      setError('Este dispositivo no soporta geolocalizacion.')
      return
    }

    rastreoActivoRef.current = true
    socket.emit('driver:start', { token: tokenChofer })

    idObservadorRef.current = navigator.geolocation.watchPosition(emitirUbicacion, (positionError) => {
      setError(positionError.message)
      rastreoActivoRef.current = false
      notificarDetencionRastreo(tokenChofer)
      setRastreoActivo(false)
    }, {
      enableHighAccuracy: true,
      maximumAge: 3000,
      timeout: 15000,
    })

    setRastreoActivo(true)
  }

  function detenerRastreo() {
    rastreoActivoRef.current = false

    if (idObservadorRef.current !== null) {
      navigator.geolocation.clearWatch(idObservadorRef.current)
      idObservadorRef.current = null
    }

    notificarDetencionRastreo(tokenChofer)
    setRastreoActivo(false)
  }

  function abrirGoogleMaps() {
    if (!destinoPedidoActivo) {
      setError('Este pedido no tiene destino GPS valido.')
      return
    }

    const url = ubicacionActualRuta
      ? `https://www.google.com/maps/dir/?api=1&origin=${ubicacionActualRuta.latitud},${ubicacionActualRuta.longitud}&destination=${destinoPedidoActivo.latitud},${destinoPedidoActivo.longitud}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${destinoPedidoActivo.latitud},${destinoPedidoActivo.longitud}`

    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function abrirWaze() {
    if (!destinoPedidoActivo) {
      setError('Este pedido no tiene destino GPS valido.')
      return
    }

    window.open(`https://waze.com/ul?ll=${destinoPedidoActivo.latitud},${destinoPedidoActivo.longitud}&navigate=yes`, '_blank', 'noopener,noreferrer')
  }

  function cerrarSesionChofer() {
    detenerRastreo()
    localStorage.removeItem('rutacontrol_chofer_token')
    localStorage.removeItem('rutacontrol_chofer_usuario')
    localStorage.removeItem('rutacontrol_chofer_pedido_activo')
    setTokenChofer('')
    setChofer(null)
    setPedidosChofer([])
    setPedidoActivo(null)
    setUltimaUbicacion(null)
    ultimaUbicacionRef.current = null
    socket.disconnect()
  }

  if (!sesionActiva) {
    return (
      <main className="min-h-screen bg-[#f3f6fb] px-4 py-6 text-[#334155]">
        <section className="mx-auto max-w-md rounded-[28px] border border-[#d8e1ec] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.10)]">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-[14px] bg-[#0076bd] text-white">
              <Truck size={24} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#385172]">Chofer</p>
              <h1 className="mt-1 text-xl font-bold text-[#26384f]">Iniciar rastreo</h1>
            </div>
          </div>

          <p className="mt-5 text-sm leading-6 text-[#496486]">
            Inicia sesion con tu usuario de chofer para compartir tu ubicacion con el panel administrativo.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a8ba3]">Correo</span>
              <div className="mt-2 flex h-12 items-center gap-3 rounded-[14px] border border-[#d8e1ec] bg-[#f8fbff] px-4">
                <Mail size={17} className="text-[#0076bd]" />
                <input className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none" name="correo" value={credenciales.correo} onChange={handleChange} type="email" required />
              </div>
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a8ba3]">Contrasena</span>
              <div className="mt-2 flex h-12 items-center gap-3 rounded-[14px] border border-[#d8e1ec] bg-[#f8fbff] px-4">
                <LockKeyhole size={17} className="text-[#0076bd]" />
                <input className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none" name="password" value={credenciales.password} onChange={handleChange} type="password" required />
              </div>
            </label>

            {error && (
              <div className="rounded-[16px] border border-[#ffc4d0] bg-[#fff0f3] p-4 text-sm font-medium text-[#d91f4c]">
                {error}
              </div>
            )}

            <button className="flex h-12 w-full items-center justify-center rounded-[14px] bg-[#0076bd] text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)] disabled:opacity-60" type="submit" disabled={cargando}>
              {cargando ? 'Validando...' : 'Entrar como chofer'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#edf2f7] px-3 py-4 text-[#334155]">
      <section className="mx-auto flex min-h-[calc(100vh-32px)] max-w-md flex-col overflow-hidden rounded-[32px] border border-[#d9e3ee] bg-[#f8fafc] shadow-[0_20px_70px_rgba(15,23,42,0.16)]">
        <div className="bg-[#0076bd] px-5 pb-9 pt-5 text-white">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">Control de Rutas</p>
              <h1 className="mt-2 text-[26px] font-bold leading-tight">{obtenerSaludo()}, {chofer.nombre?.split(' ')[0] || 'chofer'}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/14 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/16">{estadoOperativo}</span>
                <span className="rounded-full bg-white/14 px-3 py-1 text-xs font-bold text-white/80 ring-1 ring-white/16">{estadoConexion}</span>
              </div>
            </div>
            <button className="flex size-11 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/20" type="button" onClick={cerrarSesionChofer} aria-label="Cerrar sesion">
              <LogOut size={19} />
            </button>
          </div>
        </div>

        <div className="-mt-5 flex-1 space-y-4 overflow-y-auto px-4 pb-32">
          {seccionActiva !== 'ruta' && (
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[18px] border border-[#d8e1ec] bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a8ba3]">Estado</p>
              <p className="mt-1 truncate text-sm font-bold text-[#26384f]">{estadoOperativo}</p>
            </div>
            <div className="rounded-[18px] border border-[#d8e1ec] bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a8ba3]">Pedidos</p>
              <p className="mt-1 text-sm font-bold text-[#26384f]">{totalPedidosDisponibles}</p>
            </div>
            <div className="rounded-[18px] border border-[#d8e1ec] bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a8ba3]">GPS</p>
              <p className="mt-1 truncate text-sm font-bold text-[#26384f]">{ultimaUbicacion ? 'Activo' : 'Sin dato'}</p>
            </div>
          </div>
          )}

          {error && (
            <div className="rounded-[20px] border border-[#ffc4d0] bg-[#fff0f3] p-4 text-sm font-semibold text-[#d91f4c]">
              {error}
            </div>
          )}

          {seccionActiva === 'ruta' && (
          <section className="space-y-3">
            <div className="overflow-hidden rounded-[30px] border border-[#d8e1ec] bg-white p-2 shadow-[0_12px_28px_rgba(15,23,42,0.08)]">
              <div className="relative h-[calc(100vh-190px)] min-h-[560px] overflow-hidden rounded-[26px]">
                <MapaRutaActiva
                  pedido={pedidoActivo}
                  ubicacion={ultimaUbicacion}
                  rutaSugerida={rutaActivaVisible}
                  solicitudCentrado={solicitudCentradoRuta}
                  onCentrar={() => setSolicitudCentradoRuta((actual) => actual + 1)}
                />

                <div className="absolute left-3 right-3 top-3 z-[500] rounded-[22px] bg-white/95 p-4 shadow-[0_14px_28px_rgba(15,23,42,0.18)] backdrop-blur">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a8ba3]">Ruta activa</p>
                      <h2 className="mt-1 truncate text-lg font-bold text-[#26384f]">{pedidoActivo?.folio || 'Sin pedido activo'}</h2>
                      <p className="mt-1 line-clamp-1 text-sm font-medium text-[#496486]">
                        {pedidoActivo?.destino || 'Activa un pedido para ver el camino hacia tu destino.'}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${pedidoActivo ? 'bg-[#eaf6ff] text-[#0076bd]' : 'bg-[#f3f6fb] text-[#7a8ba3]'}`}>
                      {cargandoRuta ? 'Calculando' : estadoOperativo}
                    </span>
                  </div>
                </div>

                <div className="absolute bottom-3 left-3 right-3 z-[500] rounded-[24px] bg-white/95 p-4 shadow-[0_-12px_34px_rgba(15,23,42,0.16)] backdrop-blur">
                  {!rutaActivaVisible && pedidoActivo && ubicacionActualRuta && !cargandoRuta && (
                    <div className="mb-3 rounded-[16px] border border-[#ffd993] bg-[#fff8eb] px-3 py-2 text-xs font-semibold leading-5 text-[#9a5b00]">
                      No se pudo calcular ruta por calles. Usa Google Maps o Waze para navegacion guiada.
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-[16px] bg-[#f8fbff] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a8ba3]">Distancia</p>
                      <p className="mt-1 text-lg font-bold text-[#26384f]">{formatearDistancia(rutaActivaVisible?.distancia ?? pedidoActivo?.distanciaMetros)}</p>
                    </div>
                    <div className="rounded-[16px] bg-[#f8fbff] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a8ba3]">ETA</p>
                      <p className="mt-1 text-lg font-bold text-[#26384f]">{formatearDuracion(rutaActivaVisible?.duracion)}</p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <button className="flex h-12 items-center justify-center gap-2 rounded-[16px] bg-[#0076bd] text-sm font-bold text-white disabled:opacity-45" type="button" onClick={abrirGoogleMaps} disabled={!destinoPedidoActivo}>
                      <Navigation size={17} />
                      Google Maps
                    </button>
                    <button className="flex h-12 items-center justify-center gap-2 rounded-[16px] border border-[#c8d5e5] bg-white text-sm font-bold text-[#334155] disabled:opacity-45" type="button" onClick={abrirWaze} disabled={!destinoPedidoActivo}>
                      <MapPinned size={17} />
                      Waze
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {pedidoActivo && (
              <div className="rounded-[24px] bg-[#152238] p-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Accion rapida</p>
                {!llegadaRegistrada ? (
                  <button className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-white text-sm font-bold text-[#152238]" type="button" onClick={marcarLlegada} disabled={registrandoLlegada}>
                    <CheckCircle2 size={18} />
                    {registrandoLlegada ? 'Registrando llegada...' : 'Ya llegue al destino'}
                  </button>
                ) : (
                  <button className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-white text-sm font-bold text-[#152238]" type="button" onClick={finalizarPedido} disabled={finalizandoPedido}>
                    <PackageCheck size={18} />
                    {finalizandoPedido ? 'Finalizando pedido...' : 'Finalizar pedido'}
                  </button>
                )}
              </div>
            )}
          </section>
          )}

          {seccionActiva === 'gps' && (
          <section className="rounded-[26px] border border-[#d8e1ec] bg-white p-4 shadow-[0_12px_28px_rgba(15,23,42,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-[18px] bg-[#eaf6ff] text-[#0076bd]">
                  <Truck size={23} />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7a8ba3]">Turno activo</p>
                  <p className="mt-1 text-sm font-bold text-[#26384f]">{chofer.vehiculo || 'Unidad sin asignar'}</p>
                </div>
              </div>
              <button className="flex size-10 items-center justify-center rounded-full border border-[#d8e1ec] text-[#496486] disabled:opacity-50" type="button" onClick={cargarPedidosChofer} disabled={cargandoPedidos} aria-label="Actualizar pedidos">
                <RefreshCw size={17} />
              </button>
            </div>

            <div className="mt-4 rounded-[22px] bg-[#f3f7fb] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7a8ba3]">Ubicacion</p>
                  <p className="mt-1 text-sm font-semibold text-[#334155]">
                    {ultimaUbicacion ? `${formatearCoordenada(ultimaUbicacion.latitude)}, ${formatearCoordenada(ultimaUbicacion.longitude)}` : 'Esperando GPS'}
                  </p>
                </div>
                <span className={`flex size-10 items-center justify-center rounded-full ${rastreoActivo ? 'bg-[#eafaf1] text-[#087a45]' : 'bg-white text-[#7a8ba3]'}`}>
                  <Radio size={18} />
                </span>
              </div>
              <p className="mt-2 text-xs text-[#6b7f9b]">
                Precision: {ultimaUbicacion?.accuracy ? `${Math.round(ultimaUbicacion.accuracy)} m` : 'Sin dato'}
              </p>
            </div>
          </section>
          )}

          {seccionActiva === 'operacion' && (
          <>
          <section className="rounded-[28px] bg-[#152238] p-5 text-white shadow-[0_18px_34px_rgba(21,34,56,0.26)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">Trabajo actual</p>
                <h2 className="mt-2 text-xl font-bold">{pedidoActivo?.folio || 'Sin pedido activo'}</h2>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white/80">
                {pedidoActivo ? estadoOperativo : 'Libre'}
              </span>
            </div>

            <div className="mt-5 rounded-[22px] bg-white/8 p-4 ring-1 ring-white/10">
              <div className="flex items-start gap-3">
                <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0076bd]">
                  <Navigation size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/55">Destino</p>
                  <p className="mt-2 text-base font-semibold leading-6">{pedidoActivo?.destino || 'Activa un pedido para iniciar la ruta'}</p>
                  {pedidoActivo && (
                    <p className="mt-2 text-xs text-white/55">
                      {formatearCoordenada(pedidoActivo.destinoLatitud)}, {formatearCoordenada(pedidoActivo.destinoLongitud)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {pedidoActivo && <MiniMapaPedido pedido={pedidoActivo} />}

            {pedidoActivo && llegadaRegistrada && (
              <div className="mt-4 flex items-center gap-2 rounded-[18px] bg-[#eafaf1] px-4 py-3 text-sm font-bold text-[#087a45]">
                <Timer size={17} />
                Llegada {formatearHora(horaLlegada)} - estancia activa
              </div>
            )}

            <div className="mt-4 rounded-[18px] bg-white/10 px-4 py-3 ring-1 ring-white/10">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Siguiente paso</p>
              <p className="mt-1 text-sm font-semibold leading-5 text-white/82">{obtenerSiguientePaso(rastreoActivo, pedidoActivo, llegadaRegistrada)}</p>
            </div>

            <div className="mt-5 grid gap-3">
              {!rastreoActivo && (
                <button className="flex h-13 min-h-13 items-center justify-center gap-2 rounded-[18px] bg-white text-sm font-bold text-[#152238]" type="button" onClick={iniciarRastreo}>
                  <LocateFixed size={18} />
                  Iniciar rastreo
                </button>
              )}

              {rastreoActivo && !pedidoActivo && (
                <button className="flex h-13 min-h-13 items-center justify-center gap-2 rounded-[18px] bg-white/12 text-sm font-bold text-white ring-1 ring-white/16" type="button" onClick={detenerRastreo}>
                  <Power size={18} />
                  Detener rastreo
                </button>
              )}

              {rastreoActivo && pedidoActivo && !llegadaRegistrada && (
                <button className="flex h-13 min-h-13 items-center justify-center gap-2 rounded-[18px] bg-white text-sm font-bold text-[#152238]" type="button" onClick={marcarLlegada} disabled={registrandoLlegada}>
                  <CheckCircle2 size={18} />
                  {registrandoLlegada ? 'Registrando llegada...' : 'Ya llegue al destino'}
                </button>
              )}

              {rastreoActivo && pedidoActivo && llegadaRegistrada && (
                <button className="flex h-13 min-h-13 items-center justify-center gap-2 rounded-[18px] bg-white text-sm font-bold text-[#152238]" type="button" onClick={finalizarPedido} disabled={finalizandoPedido}>
                  <PackageCheck size={18} />
                  {finalizandoPedido ? 'Finalizando pedido...' : 'Finalizar pedido'}
                </button>
              )}
            </div>
          </section>

          {pedidoRecomendado && (
            <section className="rounded-[24px] border border-[#b9ddf6] bg-[#eef8ff] p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[17px] bg-white text-[#0076bd]">
                  <Sparkles size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0076bd]">Mas cercano</p>
                      <p className="mt-1 truncate text-base font-bold text-[#26384f]">{pedidoRecomendado.folio}</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0076bd]">{formatearDistancia(pedidoRecomendado.distanciaMetros)}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#496486]">{pedidoRecomendado.destino || 'Destino sin nombre'}</p>
                </div>
              </div>
              <button className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[#0076bd] text-sm font-bold text-white disabled:opacity-50" type="button" onClick={() => activarPedido(pedidoRecomendado)} disabled={cargandoPedidos || !rastreoActivo || Boolean(pedidoActivo)}>
                <PackageCheck size={17} />
                Activar este pedido
              </button>
            </section>
          )}
          </>
          )}

          {seccionActiva === 'pedidos' && (
          <section className="rounded-[24px] border border-[#d8e1ec] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-[#26384f]">Pedidos asignados</p>
                <p className="mt-1 text-sm text-[#6b7f9b]">{rastreoActivo ? 'Selecciona cuando estes listo para salir.' : 'Primero inicia el rastreo.'}</p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-full bg-[#f3f6fb] text-[#496486]">
                <ClipboardList size={18} />
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {pedidosNoActivos.map((pedido) => (
                <button key={pedido.id} className="w-full rounded-[20px] border border-[#d8e1ec] bg-[#f8fafc] p-4 text-left transition active:scale-[0.99] disabled:opacity-45" type="button" onClick={() => activarPedido(pedido)} disabled={cargandoPedidos || Boolean(pedidoActivo)}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#26384f]">{pedido.folio}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-[#6b7f9b]">{pedido.descripcion}</p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-[#8ba0ba]" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#496486]">
                      <MapPin size={13} />
                      {pedido.destino || 'Sin destino'}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0076bd]">{formatearDistancia(pedido.distanciaMetros)}</span>
                  </div>
                </button>
              ))}

              {!cargandoPedidos && pedidosNoActivos.length === 0 && (
                <div className="rounded-[20px] border border-dashed border-[#cfe0ef] bg-[#f8fafc] p-5 text-center">
                  <p className="text-sm font-bold text-[#385172]">No hay pedidos disponibles</p>
                  <p className="mt-1 text-xs text-[#7a8ba3]">Cuando administracion te asigne uno aparecera aqui.</p>
                </div>
              )}
            </div>
          </section>
          )}

          {seccionActiva === 'gps' && (
          <div className="grid grid-cols-2 gap-3">
            <button className="flex h-12 items-center justify-center gap-2 rounded-[16px] border border-[#c8d5e5] bg-white text-xs font-bold text-[#334155]" type="button" onClick={() => ultimaUbicacion && socket.emit('driver:location', { ...ultimaUbicacion, token: tokenChofer, pedidoId: pedidoActivo?.id })}>
              <Send size={16} />
              Reenviar GPS
            </button>
            <button className="flex h-12 items-center justify-center gap-2 rounded-[16px] border border-[#ffc4d0] bg-white text-xs font-bold text-[#d91f4c]" type="button" onClick={detenerRastreo} disabled={!rastreoActivo}>
              <Power size={16} />
              Detener
            </button>
          </div>
          )}
        </div>

        <nav className="fixed inset-x-0 bottom-3 z-[2000] mx-auto flex max-w-sm items-center justify-around rounded-[26px] border border-[#d8e1ec] bg-white/95 px-4 py-3 text-[#8ba0ba] shadow-[0_14px_36px_rgba(15,23,42,0.16)] backdrop-blur">
          {[
            ['operacion', 'Operacion', Home],
            ['ruta', 'Ruta', Navigation],
            ['pedidos', 'Pedidos', ClipboardList],
            ['gps', 'GPS', MapPinned],
          ].map(([id, label, Icon]) => (
            <button key={id} className={`flex flex-col items-center gap-1 ${seccionActiva === id ? 'text-[#0076bd]' : 'text-[#8ba0ba]'}`} type="button" onClick={() => setSeccionActiva(id)}>
              <Icon size={19} />
              <span className="text-[10px] font-bold">{label}</span>
            </button>
          ))}
        </nav>
      </section>
    </main>
  )
}

export default RastreoChofer
