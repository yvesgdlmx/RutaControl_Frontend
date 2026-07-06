import { useEffect } from 'react'
import { useState } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import Swal from 'sweetalert2'
import usePedidos from '../../hooks/usePedidos'
import { buscarUbicacionesApi } from '../../services/api'

const CENTRO_ZAPOPAN = [20.7236, -103.3848]

function SelectorDestinoMapa({ posicion, seleccionarDestinoMapa }) {
  useMapEvents({
    click(evento) {
      seleccionarDestinoMapa(evento.latlng)
    },
  })

  if (!posicion) return null

  return (
    <Marker position={posicion}>
      <Popup>Destino del pedido</Popup>
    </Marker>
  )
}

function CentrarMapa({ posicion }) {
  const map = useMap()
  const centro = posicion ?? CENTRO_ZAPOPAN

  useEffect(() => {
    const id = setTimeout(() => {
      map.invalidateSize()
      map.setView(centro, posicion ? Math.max(map.getZoom(), 14) : 13, { animate: false })
    }, 80)

    return () => clearTimeout(id)
  }, [centro, map, posicion])

  return null
}

function ModalPedido() {
  const [textoBusquedaDestino, setTextoBusquedaDestino] = useState('')
  const [resultadosDestino, setResultadosDestino] = useState([])
  const [buscandoDestino, setBuscandoDestino] = useState(false)
  const {
    pedidoFormulario,
    origenes,
    destinos,
    choferes,
    modalFormularioActivo,
    modoFormulario,
    cargando,
    cerrarModalFormulario,
    actualizarCampoFormulario,
    seleccionarDestinoGuardado,
    seleccionarDestinoMapa,
    guardarPedido,
  } = usePedidos()

  if (!modalFormularioActivo) {
    return null
  }

  const claseLabel = 'mb-2 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]'
  const claseCampo = 'w-full rounded-[14px] border border-[#c8d5e5] bg-white px-4 py-3 text-sm font-medium text-[#334155] outline-none transition focus:border-[#0076bd] focus:ring-4 focus:ring-[#0076bd]/10'
  const latitudDestino = String(pedidoFormulario.destinoLatitud ?? '').trim()
  const longitudDestino = String(pedidoFormulario.destinoLongitud ?? '').trim()
  const destinoSeleccionado = latitudDestino && longitudDestino && Number.isFinite(Number(latitudDestino)) && Number.isFinite(Number(longitudDestino))
    ? [Number(pedidoFormulario.destinoLatitud), Number(pedidoFormulario.destinoLongitud)]
    : null

  const buscarDestino = async () => {
    if (textoBusquedaDestino.trim().length < 3) return

    try {
      setBuscandoDestino(true)
      const datos = await buscarUbicacionesApi(textoBusquedaDestino)
      setResultadosDestino(datos.resultados)
    } catch {
      await Swal.fire('Sin resultados', 'No se pudo buscar esa ubicacion.', 'info')
    } finally {
      setBuscandoDestino(false)
    }
  }

  const seleccionarResultadoDestino = (resultado) => {
    actualizarCampoFormulario({ target: { name: 'destinoId', value: '' } })
    actualizarCampoFormulario({ target: { name: 'destino', value: resultado.nombre } })
    actualizarCampoFormulario({ target: { name: 'destinoLatitud', value: resultado.latitud } })
    actualizarCampoFormulario({ target: { name: 'destinoLongitud', value: resultado.longitud } })
    setResultadosDestino([])
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#334155]/40 px-4 py-6">
      <form className="scrollbar-suave max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[26px] border border-[#d8e1ec] bg-white shadow-xl" onSubmit={guardarPedido}>
        <div className="border-b border-[#d8e1ec] bg-[#f8fbff] px-7 py-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Pedido
              </span>
              <h2 className="mt-4 text-xl font-bold text-[#26384f]">
                {modoFormulario === 'editar' ? 'Editar pedido' : 'Nuevo pedido'}
              </h2>
              <p className="mt-1 text-sm text-[#3e5b84]">Captura la solicitud, su origen operativo y el destino final.</p>
            </div>
            <button className="rounded-[12px] border border-[#d8e1ec] bg-white px-3 py-2 text-sm font-bold text-[#385172] transition hover:border-[#b8c7d9]" type="button" onClick={cerrarModalFormulario}>
              Cerrar
            </button>
          </div>
        </div>

        <div className="space-y-6 p-7">
          <section>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Solicitud
            </span>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label>
                <span className={claseLabel}>Area solicitante</span>
                <input
                  className={claseCampo}
                  name="areaSolicitante"
                  value={pedidoFormulario.areaSolicitante}
                  onChange={actualizarCampoFormulario}
                  placeholder="Ej. Mantenimiento"
                  required
                />
              </label>

              <label>
                <span className={claseLabel}>Prioridad</span>
                <select
                  className={claseCampo}
                  name="prioridad"
                  value={pedidoFormulario.prioridad}
                  onChange={actualizarCampoFormulario}
                >
                  <option>Baja</option>
                  <option>Media</option>
                  <option>Alta</option>
                </select>
              </label>

              <label className="md:col-span-2">
                <span className={claseLabel}>Chofer asignado</span>
                <select
                  className={claseCampo}
                  name="chofer_id"
                  value={pedidoFormulario.chofer_id}
                  onChange={actualizarCampoFormulario}
                >
                  <option value="">Sin chofer asignado</option>
                  {choferes.map((chofer) => (
                    <option key={chofer.id} value={chofer.id}>
                      {chofer.vehiculo ? `${chofer.nombre} - ${chofer.vehiculo}` : chofer.nombre}
                    </option>
                  ))}
                </select>
                {choferes.length === 0 && (
                  <span className="mt-2 block text-xs font-semibold text-[#d91f4c]">
                    No hay choferes registrados. Crea uno desde la seccion Choferes o Usuarios.
                  </span>
                )}
              </label>
            </div>
          </section>

          <section className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Ruta
            </span>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label>
                <span className={claseLabel}>Origen</span>
                <select
                  className={claseCampo}
                  name="origen"
                  value={pedidoFormulario.origen}
                  onChange={actualizarCampoFormulario}
                >
                  <option value="">Sin origen</option>
                  {origenes.map((origen) => (
                    <option key={origen.id} value={origen.nombre}>
                      {origen.direccion ? `${origen.nombre} - ${origen.direccion}` : origen.nombre}
                    </option>
                  ))}
                </select>
                {origenes.length === 0 && (
                  <span className="mt-2 block text-xs font-semibold text-[#d91f4c]">
                    No hay origenes guardados. Puedes continuar sin origen.
                  </span>
                )}
              </label>

              <div>
                <span className={claseLabel}>Destino frecuente</span>
                <select className={claseCampo} value={pedidoFormulario.destinoId} onChange={seleccionarDestinoGuardado}>
                  <option value="">Selecciona un destino guardado</option>
                  {destinos.map((destino) => (
                    <option key={destino.id} value={destino.id}>
                      {destino.direccion ? `${destino.nombre} - ${destino.direccion}` : destino.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <span className={claseLabel}>Buscar destino</span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input className={claseCampo} value={textoBusquedaDestino} onChange={(evento) => setTextoBusquedaDestino(evento.target.value)} placeholder="Ej. Av. Patria Zapopan Jalisco, Plaza Andares..." />
                  <button className="rounded-[14px] bg-[#0076bd] px-5 py-3 text-sm font-bold text-white disabled:opacity-60" type="button" onClick={buscarDestino} disabled={buscandoDestino}>
                    {buscandoDestino ? 'Buscando...' : 'Buscar'}
                  </button>
                </div>
                {resultadosDestino.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {resultadosDestino.map((resultado) => (
                      <button key={`${resultado.latitud}-${resultado.longitud}`} className="block w-full rounded-[12px] border border-[#d8e1ec] bg-white p-3 text-left text-xs font-semibold text-[#334155] hover:border-[#7ebfec]" type="button" onClick={() => seleccionarResultadoDestino(resultado)}>
                        {resultado.direccion}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label>
                <span className={claseLabel}>Nombre del destino</span>
                <input
                  className={claseCampo}
                  name="destino"
                  value={pedidoFormulario.destino}
                  onChange={actualizarCampoFormulario}
                  placeholder="Lugar de entrega"
                />
                <span className="mt-2 block text-xs font-semibold leading-5 text-[#6b7f9b]">
                  El nombre ayuda a identificar el pedido, pero la ubicacion real debe venir del buscador, del mapa o de coordenadas validas.
                </span>
              </label>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px]">
              <div className="overflow-hidden rounded-[18px] border border-[#d8e1ec] bg-white">
                <div className="h-[260px]">
                  <MapContainer center={destinoSeleccionado ?? CENTRO_ZAPOPAN} zoom={13} scrollWheelZoom className="h-full w-full">
                    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <CentrarMapa posicion={destinoSeleccionado} />
                    <SelectorDestinoMapa posicion={destinoSeleccionado} seleccionarDestinoMapa={seleccionarDestinoMapa} />
                  </MapContainer>
                </div>
              </div>

              <div className="rounded-[18px] border border-[#d8e1ec] bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]">Coordenadas destino</p>
                <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className={claseLabel}>Latitud</span>
                    <input className={claseCampo} name="destinoLatitud" value={pedidoFormulario.destinoLatitud} onChange={actualizarCampoFormulario} inputMode="decimal" required />
                  </label>
                  <label className="block">
                    <span className={claseLabel}>Longitud</span>
                    <input className={claseCampo} name="destinoLongitud" value={pedidoFormulario.destinoLongitud} onChange={actualizarCampoFormulario} inputMode="decimal" required />
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section>
            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className={claseLabel}>Estado</span>
                <select
                  className={claseCampo}
                  name="estado"
                  value={pedidoFormulario.estado}
                  onChange={actualizarCampoFormulario}
                >
                  <option>Pendiente</option>
                  <option>Asignado</option>
                  <option>En camino</option>
                  <option>En sitio</option>
                  <option>Comprado</option>
                  <option>Entregado</option>
                  <option>Cancelado</option>
                </select>
              </label>
            </div>

            <label className="mt-4 block">
              <span className={claseLabel}>Descripcion</span>
              <textarea
                className={`${claseCampo} min-h-28 resize-y`}
                name="descripcion"
                value={pedidoFormulario.descripcion}
                onChange={actualizarCampoFormulario}
                placeholder="Describe el material, herramienta, compra o requerimiento."
                required
              />
            </label>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-[#e7edf5] pt-5 sm:flex-row sm:justify-end">
            <button className="rounded-[14px] border border-[#d8e1ec] bg-white px-5 py-3 text-sm font-bold text-[#385172] transition hover:border-[#b8c7d9]" type="button" onClick={cerrarModalFormulario}>
              Cancelar
            </button>
            <button className="rounded-[14px] bg-[#0076bd] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)] disabled:opacity-60" type="submit" disabled={cargando}>
              {cargando ? 'Guardando...' : 'Guardar pedido'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ModalPedido
