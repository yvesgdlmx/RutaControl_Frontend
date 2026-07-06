import { Edit3, MapPin, Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import Swal from 'sweetalert2'
import Card from '../components/Card'
import { actualizarOrigenApi, buscarUbicacionesApi, crearOrigenApi, eliminarOrigenApi, obtenerOrigenesApi } from '../services/api'
import { socket } from '../services/trackingSocket'

const CENTRO_ZAPOPAN = [20.7236, -103.3848]

const origenInicial = {
  nombre: '',
  direccion: '',
  latitud: '',
  longitud: '',
}

function SelectorMapa({ posicion, seleccionarPosicion }) {
  useMapEvents({
    click(evento) {
      seleccionarPosicion(evento.latlng)
    },
  })

  if (!posicion) {
    return null
  }

  return (
    <Marker position={posicion}>
      <Popup>Origen seleccionado</Popup>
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

function formatearCoordenada(valor) {
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero.toFixed(6) : 'Sin dato'
}

function Origenes() {
  const [origenes, setOrigenes] = useState([])
  const [origenFormulario, setOrigenFormulario] = useState(origenInicial)
  const [origenEditando, setOrigenEditando] = useState(null)
  const [textoBusqueda, setTextoBusqueda] = useState('')
  const [resultadosBusqueda, setResultadosBusqueda] = useState([])
  const [cargando, setCargando] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const claseLabel = 'mb-2 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]'
  const claseCampo = 'w-full rounded-[14px] border border-[#c8d5e5] bg-white px-4 py-3 text-sm font-medium text-[#334155] outline-none transition focus:border-[#0076bd] focus:ring-4 focus:ring-[#0076bd]/10'

  const posicionSeleccionada = useMemo(() => {
    const latitudTexto = String(origenFormulario.latitud ?? '').trim()
    const longitudTexto = String(origenFormulario.longitud ?? '').trim()

    if (!latitudTexto || !longitudTexto) {
      return null
    }

    const latitud = Number(latitudTexto)
    const longitud = Number(longitudTexto)

    if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
      return null
    }

    return [latitud, longitud]
  }, [origenFormulario.latitud, origenFormulario.longitud])

  const cargarOrigenes = async () => {
    try {
      const datos = await obtenerOrigenesApi()
      setOrigenes(datos.origenes)
    } catch {
      setOrigenes([])
    }
  }

  useEffect(() => {
    const idCargaInicial = setTimeout(cargarOrigenes, 0)
    socket.connect()
    socket.emit('admin:join')
    socket.on('origenes:actualizados', cargarOrigenes)

    return () => {
      clearTimeout(idCargaInicial)
      socket.off('origenes:actualizados', cargarOrigenes)
    }
  }, [])

  const handleChange = (evento) => {
    const { name, value } = evento.target
    setOrigenFormulario((actual) => ({ ...actual, [name]: value }))
  }

  const seleccionarPosicion = (latlng) => {
    setOrigenFormulario((actual) => ({
      ...actual,
      latitud: latlng.lat.toFixed(7),
      longitud: latlng.lng.toFixed(7),
    }))
  }

  const buscarUbicacion = async () => {
    if (textoBusqueda.trim().length < 3) return

    try {
      setBuscando(true)
      const datos = await buscarUbicacionesApi(textoBusqueda)
      setResultadosBusqueda(datos.resultados)
    } catch {
      await Swal.fire('Sin resultados', 'No se pudo buscar esa ubicacion.', 'info')
    } finally {
      setBuscando(false)
    }
  }

  const seleccionarResultadoBusqueda = (resultado) => {
    setOrigenFormulario((actual) => ({
      ...actual,
      nombre: actual.nombre || resultado.nombre,
      direccion: resultado.direccion,
      latitud: resultado.latitud,
      longitud: resultado.longitud,
    }))
    setResultadosBusqueda([])
  }

  const limpiarFormulario = () => {
    setOrigenFormulario(origenInicial)
    setOrigenEditando(null)
  }

  const editarOrigen = (origen) => {
    setOrigenEditando(origen)
    setOrigenFormulario({
      nombre: origen.nombre,
      direccion: origen.direccion ?? '',
      latitud: origen.latitud ?? '',
      longitud: origen.longitud ?? '',
    })
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    try {
      setCargando(true)

      const payload = {
        nombre: origenFormulario.nombre.trim(),
        direccion: origenFormulario.direccion.trim() || null,
        latitud: origenFormulario.latitud || null,
        longitud: origenFormulario.longitud || null,
      }

      if (origenEditando) {
        await actualizarOrigenApi(origenEditando.id, payload)
      } else {
        await crearOrigenApi(payload)
      }

      await cargarOrigenes()
      limpiarFormulario()
      await Swal.fire({
        title: origenEditando ? 'Origen actualizado' : 'Origen guardado',
        text: 'La ubicacion quedo disponible para pedidos.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch {
      await Swal.fire('Error', 'No se pudo guardar el origen.', 'error')
    } finally {
      setCargando(false)
    }
  }

  const eliminarOrigen = async (origen) => {
    const resultado = await Swal.fire({
      title: 'Eliminar origen',
      text: `Esta accion ocultara ${origen.nombre} del catalogo.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d91f4c',
      cancelButtonColor: '#385172',
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!resultado.isConfirmed) {
      return
    }

    try {
      await eliminarOrigenApi(origen.id)
      await cargarOrigenes()
      await Swal.fire({
        title: 'Origen eliminado',
        text: 'El origen fue retirado del catalogo.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch {
      await Swal.fire('Error', 'No se pudo eliminar el origen.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Operacion
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Origenes</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Guarda bases y puntos de salida con direccion y coordenadas exactas.</p>
          </div>
          <div className="w-full rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-4 md:w-32">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">Total</p>
            <p className="mt-3 text-2xl font-bold text-[#26384f]">{origenes.length}</p>
          </div>
        </div>
      </Card>

      <section className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-[12px] bg-[#eef8ff] text-[#0076bd]">
              <MapPin size={19} />
            </span>
            <div>
              <h2 className="font-bold text-[#26384f]">{origenEditando ? 'Editar origen' : 'Nuevo origen'}</h2>
              <p className="mt-1 text-sm text-[#3e5b84]">Haz clic en el mapa para fijar el punto.</p>
            </div>
          </div>

          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <section className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-5">
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Busqueda
              </span>
              <label className="mt-4 block">
                <span className={claseLabel}>Buscar ubicacion</span>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input className={claseCampo} value={textoBusqueda} onChange={(evento) => setTextoBusqueda(evento.target.value)} placeholder="Ej. Av. Patria Zapopan Jalisco" />
                  <button className="rounded-[14px] bg-[#0076bd] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.18)] disabled:opacity-60" type="button" onClick={buscarUbicacion} disabled={buscando}>
                    {buscando ? 'Buscando...' : 'Buscar'}
                  </button>
                </div>
              </label>
              {resultadosBusqueda.length > 0 && (
                <div className="mt-3 space-y-2">
                  {resultadosBusqueda.map((resultado) => (
                    <button key={`${resultado.latitud}-${resultado.longitud}`} className="block w-full rounded-[12px] border border-[#d8e1ec] bg-white p-3 text-left text-xs font-semibold text-[#334155] hover:border-[#7ebfec]" type="button" onClick={() => seleccionarResultadoBusqueda(resultado)}>
                      {resultado.direccion}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-[18px] border border-[#d8e1ec] bg-white p-5">
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Datos
              </span>
              <label className="mt-4 block">
                <span className={claseLabel}>Nombre</span>
                <input
                  className={claseCampo}
                  name="nombre"
                  value={origenFormulario.nombre}
                  onChange={handleChange}
                  placeholder="Ej. Base Optimex Zapopan"
                  required
                />
              </label>

              <label className="mt-4 block">
                <span className={claseLabel}>Direccion exacta</span>
                <textarea
                  className={`${claseCampo} min-h-20 resize-y`}
                  name="direccion"
                  value={origenFormulario.direccion}
                  onChange={handleChange}
                  placeholder="Calle, numero, colonia, municipio..."
                />
              </label>
            </section>

            <section className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-5">
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Coordenadas
              </span>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={claseLabel}>Latitud</span>
                  <input
                    className={claseCampo}
                    name="latitud"
                    value={origenFormulario.latitud}
                    onChange={handleChange}
                    placeholder="20.7236000"
                  />
                </label>
                <label className="block">
                  <span className={claseLabel}>Longitud</span>
                  <input
                    className={claseCampo}
                    name="longitud"
                    value={origenFormulario.longitud}
                    onChange={handleChange}
                    placeholder="-103.3848000"
                  />
                </label>
              </div>
            </section>

            <div className="flex gap-3">
              <button className="inline-flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)] disabled:opacity-60" type="submit" disabled={cargando}>
                {origenEditando ? <Save size={17} /> : <Plus size={17} />}
                {origenEditando ? 'Guardar cambios' : 'Guardar origen'}
              </button>
              {origenEditando && (
                <button className="h-[46px] rounded-[14px] border border-[#d8e1ec] px-5 text-sm font-bold text-[#385172]" type="button" onClick={limpiarFormulario}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </Card>

        <Card className="h-full min-h-[720px] overflow-hidden">
          <div className="h-full min-h-[720px]">
            <MapContainer center={posicionSeleccionada ?? CENTRO_ZAPOPAN} zoom={13} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <CentrarMapa posicion={posicionSeleccionada} />
              <SelectorMapa posicion={posicionSeleccionada} seleccionarPosicion={seleccionarPosicion} />
              {origenes.map((origen) => {
                const latitud = Number(origen.latitud)
                const longitud = Number(origen.longitud)

                if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
                  return null
                }

                return (
                  <Marker key={origen.id} position={[latitud, longitud]}>
                    <Popup>
                      <strong>{origen.nombre}</strong>
                      <br />
                      {origen.direccion || 'Sin direccion'}
                    </Popup>
                  </Marker>
                )
              })}
            </MapContainer>
          </div>
        </Card>
      </section>

      <Card>
        <div className="border-b border-[#d8e1ec] p-7">
          <h2 className="text-base font-bold text-[#26384f]">Origenes guardados</h2>
          <p className="mt-2 text-sm text-[#3e5b84]">Estos puntos aparecen en el selector de pedidos.</p>
        </div>
        <div className="overflow-x-auto p-7">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.24em] text-[#385172]">
              <tr>
                <th className="px-4 py-5">Nombre</th>
                <th className="px-4 py-5">Direccion</th>
                <th className="px-4 py-5">Latitud</th>
                <th className="px-4 py-5">Longitud</th>
                <th className="px-4 py-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7edf5]">
              {origenes.map((origen) => (
                <tr key={origen.id}>
                  <td className="px-4 py-5 font-bold text-[#334155]">{origen.nombre}</td>
                  <td className="px-4 py-5 text-[#334155]">{origen.direccion || 'Sin direccion'}</td>
                  <td className="px-4 py-5 text-[#334155]">{formatearCoordenada(origen.latitud)}</td>
                  <td className="px-4 py-5 text-[#334155]">{formatearCoordenada(origen.longitud)}</td>
                  <td className="px-4 py-5">
                    <div className="flex justify-end gap-2">
                      <button className="flex size-9 items-center justify-center rounded-[12px] border border-[#d8e1ec] text-[#385172]" type="button" onClick={() => editarOrigen(origen)} aria-label="Editar origen">
                        <Edit3 size={16} />
                      </button>
                      <button className="flex size-9 items-center justify-center rounded-[12px] border border-[#ffc8d4] bg-[#fff1f4] text-[#d91f4c]" type="button" onClick={() => eliminarOrigen(origen)} aria-label="Eliminar origen">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {origenes.length === 0 && (
            <div className="rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-6 text-center text-sm font-semibold text-[#3e5b84]">
              No hay origenes registrados.
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

export default Origenes
