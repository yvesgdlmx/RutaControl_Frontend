import { Activity, Clock3, Crosshair, Gauge, History, LocateFixed, MapPin, Radio, Satellite, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet'
import Card from '../components/Card'
import { buscarRutaSugeridaApi } from '../services/api'
import { socket } from '../services/trackingSocket'

const CENTRO_PREDETERMINADO = [20.7236, -103.3848]

function formatearCoordenada(value) {
  return Number.isFinite(value) ? value.toFixed(6) : 'Sin dato'
}

function formatearFecha(value) {
  if (!value) {
    return 'Sin dato'
  }

  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value))
}

function formatearFechaCompleta(value) {
  if (!value) {
    return 'Sin dato'
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatearVelocidad(value) {
  const velocidad = Number(value)

  if (!Number.isFinite(velocidad)) {
    return 'Sin dato'
  }

  return `${Math.max(0, Math.round(velocidad * 3.6))} km/h`
}

function formatearPrecision(value) {
  const precision = Number(value)

  if (!Number.isFinite(precision)) {
    return 'Sin dato'
  }

  return `${Math.round(precision)} m`
}

function formatearDistancia(value) {
  const metros = Number(value)

  if (!Number.isFinite(metros)) {
    return 'Sin dato'
  }

  if (metros >= 1000) {
    return `${(metros / 1000).toFixed(1)} km`
  }

  return `${Math.round(metros)} m`
}

function formatearDuracion(value) {
  const segundos = Number(value)

  if (!Number.isFinite(segundos)) {
    return 'Sin dato'
  }

  const minutos = Math.max(1, Math.round(segundos / 60))

  if (minutos >= 60) {
    const horas = Math.floor(minutos / 60)
    const minutosRestantes = minutos % 60
    return `${horas} h ${minutosRestantes} min`
  }

  return `${minutos} min`
}

function obtenerCalidadGps(precision) {
  const metros = Number(precision)

  if (!Number.isFinite(metros)) {
    return { texto: 'Sin precision', clase: 'bg-[#f3f6fb] text-[#496486] border-[#d7e1ed]' }
  }

  if (metros <= 20) {
    return { texto: 'Alta precision', clase: 'bg-[#eafaf1] text-[#087a45] border-[#a7e7c1]' }
  }

  if (metros <= 60) {
    return { texto: 'Precision media', clase: 'bg-[#fff7e8] text-[#b66a00] border-[#ffd993]' }
  }

  return { texto: 'Baja precision', clase: 'bg-[#fff0f3] text-[#d91f4c] border-[#ffc4d0]' }
}

function ControlMapaSeguimiento({ posicion, solicitudCentrado }) {
  const map = useMap()
  const posicionRef = useRef(posicion)

  useEffect(() => {
    map.invalidateSize()
  }, [map])

  useEffect(() => {
    posicionRef.current = posicion
  }, [posicion])

  useEffect(() => {
    if (solicitudCentrado === 0 || !posicionRef.current) {
      return
    }

    map.setView(posicionRef.current, Math.max(map.getZoom(), 16), { animate: true })
  }, [map, solicitudCentrado])

  return null
}

function Seguimiento() {
  const [choferes, setChoferes] = useState([])
  const [estadoConexion, setEstadoConexion] = useState(socket.connected ? 'Conectado' : 'Desconectado')
  const [choferSeleccionadoId, setChoferSeleccionadoId] = useState(null)
  const [rutaSugerida, setRutaSugerida] = useState(null)
  const [solicitudCentrado, setSolicitudCentrado] = useState(0)

  const choferesOrdenados = useMemo(() => {
    return [...choferes].sort((a, b) => new Date(b.timestamp ?? 0) - new Date(a.timestamp ?? 0))
  }, [choferes])
  const choferActivo = choferesOrdenados.find((chofer) => chofer.driverId === choferSeleccionadoId) ?? choferesOrdenados[0]
  const posicion = useMemo(() => {
    if (!choferActivo) {
      return null
    }

    return [choferActivo.latitude, choferActivo.longitude]
  }, [choferActivo])
  const destinoActivo = choferActivo?.pedidoActivo
  const posicionDestino = useMemo(() => {
    if (!destinoActivo || !Number.isFinite(Number(destinoActivo.destinoLatitud)) || !Number.isFinite(Number(destinoActivo.destinoLongitud))) {
      return null
    }

    return [Number(destinoActivo.destinoLatitud), Number(destinoActivo.destinoLongitud)]
  }, [destinoActivo])
  const recorrido = useMemo(() => choferActivo?.history?.map((punto) => [punto.latitude, punto.longitude]) ?? [], [choferActivo])
  const totalPuntos = choferesOrdenados.reduce((total, chofer) => total + (chofer.history?.length ?? 0), 0)
  const calidadGps = obtenerCalidadGps(choferActivo?.accuracy)
  const claveRutaSugerida = posicion && posicionDestino
    ? `${posicion[0].toFixed(5)},${posicion[1].toFixed(5)}-${posicionDestino[0].toFixed(5)},${posicionDestino[1].toFixed(5)}`
    : ''

  useEffect(() => {
    socket.connect()
    socket.emit('admin:join')

    function handleConnect() {
      setEstadoConexion('Conectado')
      socket.emit('admin:join')
    }

    function handleDisconnect() {
      setEstadoConexion('Desconectado')
    }

    function handleSnapshot(snapshot) {
      setChoferes(snapshot)
    }

    function handleDriverLocation(estadoChofer) {
      setChoferes((choferesActuales) => {
        const indiceExistente = choferesActuales.findIndex((chofer) => chofer.driverId === estadoChofer.driverId)

        if (indiceExistente === -1) {
          return [estadoChofer, ...choferesActuales]
        }

        return choferesActuales.map((chofer, indice) => (indice === indiceExistente ? estadoChofer : chofer))
      })
    }

    function handleDriverStopped({ driverId }) {
      setChoferes((choferesActuales) => choferesActuales.filter((chofer) => chofer.driverId !== driverId))
      setChoferSeleccionadoId((idActual) => (idActual === driverId ? null : idActual))
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('tracking:snapshot', handleSnapshot)
    socket.on('driver:location', handleDriverLocation)
    socket.on('driver:stopped', handleDriverStopped)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('tracking:snapshot', handleSnapshot)
      socket.off('driver:location', handleDriverLocation)
      socket.off('driver:stopped', handleDriverStopped)
    }
  }, [])

  useEffect(() => {
    if (!posicion || !posicionDestino) {
      const idLimpiarRuta = setTimeout(() => {
        setRutaSugerida(null)
      }, 0)

      return () => clearTimeout(idLimpiarRuta)
    }

    const controlador = new AbortController()
    const idCalculoRuta = setTimeout(async () => {
      try {
        const ruta = await buscarRutaSugeridaApi(posicion, posicionDestino, controlador.signal)
        setRutaSugerida(ruta)
      } catch (errorRuta) {
        if (errorRuta.name === 'AbortError') {
          return
        }

        setRutaSugerida(null)
      }
    }, 350)

    return () => {
      controlador.abort()
      clearTimeout(idCalculoRuta)
    }
  }, [claveRutaSugerida, posicion, posicionDestino])

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Seguimiento
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Ubicacion en tiempo real</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#496486]">
              Monitorea unidades activas, calidad de senal GPS y recorrido enviado desde el telefono del chofer.
            </p>
          </div>
          <div className="w-full rounded-[20px] border border-[#cfe0ef] bg-[#f8fbff] p-4 md:w-56">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#496486]">Socket</p>
              <span className={`size-3 rounded-full ${estadoConexion === 'Conectado' ? 'bg-[#35d09f]' : 'bg-[#d91f4c]'}`} />
            </div>
            <p className="mt-4 text-2xl font-bold text-[#26384f]">{estadoConexion}</p>
            <p className="mt-1 text-xs font-medium text-[#6b7f9b]">Canal administrativo</p>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          ['Unidades en mapa', choferesOrdenados.length, 'Transmitiendo al panel', UsersRound],
          ['Puntos recibidos', totalPuntos, 'Historial en memoria', History],
          ['Precision GPS', formatearPrecision(choferActivo?.accuracy), calidadGps.texto, Crosshair],
          ['Velocidad', formatearVelocidad(choferActivo?.speed), 'Lectura actual', Gauge],
        ].map(([label, value, detail, Icon]) => (
          <Card key={label} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6b7f9b]">{label}</p>
                <p className="mt-3 text-2xl font-bold text-[#26384f]">{value}</p>
                <p className="mt-1 text-sm text-[#496486]">{detail}</p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-[14px] bg-[#eaf6ff] text-[#0076bd]">
                <Icon size={19} />
              </span>
            </div>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_390px]">
        <Card className="flex min-h-[760px] flex-col overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
                Mapa
              </span>
              <h2 className="mt-3 text-lg font-bold text-[#26384f]">Vista de seguimiento</h2>
              <p className="mt-1 text-sm text-[#496486]">Centro predeterminado en Zapopan, Jalisco.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                className="inline-flex items-center gap-2 rounded-full border border-[#cfe0ef] bg-white px-3 py-1.5 text-xs font-bold text-[#0076bd] disabled:cursor-not-allowed disabled:opacity-45"
                type="button"
                onClick={() => setSolicitudCentrado((valor) => valor + 1)}
                disabled={!posicion}
              >
                <LocateFixed size={14} />
                Centrar unidad
              </button>
              <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${calidadGps.clase}`}>
                {calidadGps.texto}
              </span>
            </div>
          </div>
          <div className="min-h-[620px] flex-1">
            <MapContainer center={posicion ?? CENTRO_PREDETERMINADO} zoom={posicion ? 16 : 12} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {posicion && (
                <>
                  <ControlMapaSeguimiento posicion={posicion} solicitudCentrado={solicitudCentrado} />
                  <Circle
                    center={posicion}
                    pathOptions={{ color: '#0076bd', fillColor: '#7dd3fc', fillOpacity: 0.12, weight: 1 }}
                    radius={choferActivo.accuracy ?? 25}
                  />
                  {recorrido.length > 1 && <Polyline positions={recorrido} pathOptions={{ color: '#0076bd', weight: 4 }} />}
                  {rutaSugerida?.puntos?.length > 1 && (
                    <Polyline positions={rutaSugerida.puntos} pathOptions={{ color: '#d91f4c', weight: 5, opacity: 0.9 }} />
                  )}
                  {!rutaSugerida && posicionDestino && <Polyline positions={[posicion, posicionDestino]} pathOptions={{ color: '#d91f4c', dashArray: '8 10', weight: 3, opacity: 0.65 }} />}
                  <CircleMarker center={posicion} pathOptions={{ color: '#0076bd', fillColor: '#0076bd', fillOpacity: 1, weight: 4 }} radius={10}>
                    <Tooltip direction="top" offset={[0, -12]} permanent>
                      {choferActivo.driverName}
                    </Tooltip>
                    <Popup>
                      <strong>{choferActivo.driverName}</strong>
                      <br />
                      Lat: {formatearCoordenada(choferActivo.latitude)}
                      <br />
                      Lng: {formatearCoordenada(choferActivo.longitude)}
                      <br />
                      Precision: {formatearPrecision(choferActivo.accuracy)}
                    </Popup>
                  </CircleMarker>
                  {posicionDestino && (
                    <CircleMarker center={posicionDestino} pathOptions={{ color: '#d91f4c', fillColor: '#d91f4c', fillOpacity: 0.92, weight: 3 }} radius={9}>
                      <Tooltip direction="top" offset={[0, -12]} permanent>
                        Destino
                      </Tooltip>
                      <Popup>
                        <strong>{destinoActivo.folio}</strong>
                        <br />
                        {destinoActivo.destino || 'Destino sin nombre'}
                        <br />
                        Lat: {formatearCoordenada(Number(destinoActivo.destinoLatitud))}
                        <br />
                        Lng: {formatearCoordenada(Number(destinoActivo.destinoLongitud))}
                      </Popup>
                    </CircleMarker>
                  )}
                </>
              )}
            </MapContainer>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-[14px] bg-[#eaf6ff] text-[#0076bd]">
                  <Satellite size={20} />
                </span>
                <div>
                  <h2 className="font-bold text-[#26384f]">Unidad activa</h2>
                  <p className="text-sm text-[#496486]">{choferActivo ? choferActivo.driverName : 'Esperando ubicacion'}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-5 text-sm">
              {destinoActivo && (
                <div className="rounded-[16px] border border-[#ffc4d0] bg-[#fff7f9] p-4">
                  <div className="flex items-center gap-2 text-[#d91f4c]">
                    <MapPin size={16} />
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em]">Pedido activo</p>
                  </div>
                  <p className="mt-2 font-bold text-[#334155]">{destinoActivo.folio}</p>
                  <p className="mt-1 text-sm leading-5 text-[#496486]">{destinoActivo.destino || 'Destino sin nombre'}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-[12px] border border-[#ffd1da] bg-white px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9f4a60]">Distancia</p>
                      <p className="mt-1 font-semibold text-[#334155]">{formatearDistancia(rutaSugerida?.distancia)}</p>
                    </div>
                    <div className="rounded-[12px] border border-[#ffd1da] bg-white px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9f4a60]">ETA</p>
                      <p className="mt-1 font-semibold text-[#334155]">{formatearDuracion(rutaSugerida?.duracion)}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#6b7f9b]">
                    {formatearCoordenada(Number(destinoActivo.destinoLatitud))}, {formatearCoordenada(Number(destinoActivo.destinoLongitud))}
                  </p>
                </div>
              )}

              {[
                ['Conexion', estadoConexion, Radio],
                ['Ultima actualizacion', formatearFecha(choferActivo?.timestamp), Clock3],
                ['Ultimo pulso', formatearFechaCompleta(choferActivo?.timestamp), Activity],
                ['Coordenadas', `${formatearCoordenada(choferActivo?.latitude)}, ${formatearCoordenada(choferActivo?.longitude)}`, MapPin],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-[16px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
                  <div className="flex items-center gap-2 text-[#6b7f9b]">
                    <Icon size={16} className="text-[#0076bd]" />
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em]">{label}</p>
                  </div>
                  <p className="mt-2 break-words font-semibold text-[#334155]">{value}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
              <h2 className="text-base font-bold text-[#26384f]">Choferes transmitiendo</h2>
              <p className="mt-1 text-sm text-[#496486]">Selecciona una unidad para centrarla en el mapa.</p>
            </div>
            <div className="max-h-[320px] space-y-3 overflow-y-auto p-5">
              {choferesOrdenados.map((chofer) => {
                const activo = chofer.driverId === choferActivo?.driverId

                return (
                  <button
                    key={chofer.driverId}
                    type="button"
                    onClick={() => setChoferSeleccionadoId(chofer.driverId)}
                    className={`w-full rounded-[18px] border p-4 text-left transition ${
                      activo ? 'border-[#9bd8ff] bg-[#eef8ff]' : 'border-[#d8e1ec] bg-white hover:border-[#b9d2ea] hover:bg-[#f8fbff]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#26384f]">{chofer.driverName}</p>
                        <p className="mt-1 text-xs font-medium text-[#6b7f9b]">{formatearFechaCompleta(chofer.timestamp)}</p>
                      </div>
                      <span className="size-2.5 rounded-full bg-[#35d09f]" />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-[#496486]">
                      {formatearPrecision(chofer.accuracy)} - {formatearVelocidad(chofer.speed)}
                    </p>
                  </button>
                )
              })}

              {choferesOrdenados.length === 0 && (
                <div className="rounded-[18px] border border-dashed border-[#cfe0ef] bg-[#f8fbff] p-6 text-center">
                  <span className="mx-auto flex size-11 items-center justify-center rounded-[14px] bg-[#eaf6ff] text-[#0076bd]">
                    <Satellite size={19} />
                  </span>
                  <p className="mt-4 text-sm font-semibold text-[#385172]">Sin unidades transmitiendo.</p>
                  <p className="mt-1 text-sm text-[#6b7f9b]">Inicia el rastreo desde el telefono para ver actividad aqui.</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </section>
    </div>
  )
}

export default Seguimiento




