import { Save, Settings } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import Card from '../components/Card'
import { actualizarConfiguracionApi, obtenerConfiguracionApi } from '../services/api'
import { socket } from '../services/trackingSocket'

function Configuracion() {
  const [configuraciones, setConfiguraciones] = useState([])
  const [valores, setValores] = useState({})
  const [guardandoId, setGuardandoId] = useState(null)
  const claseCampo = 'h-11 w-full rounded-[14px] border border-[#c8d5e5] bg-white px-4 text-sm font-medium text-[#334155] outline-none transition focus:border-[#0076bd] focus:ring-4 focus:ring-[#0076bd]/10'

  const cargarConfiguracion = async () => {
    try {
      const datos = await obtenerConfiguracionApi()
      setConfiguraciones(datos.configuraciones)
      setValores(Object.fromEntries(datos.configuraciones.map((configuracion) => [configuracion.id, configuracion.valor ?? ''])))
    } catch {
      setConfiguraciones([])
      setValores({})
    }
  }

  useEffect(() => {
    const idCargaInicial = setTimeout(cargarConfiguracion, 0)
    socket.connect()
    socket.emit('admin:join')
    socket.on('configuracion:actualizada', cargarConfiguracion)

    return () => {
      clearTimeout(idCargaInicial)
      socket.off('configuracion:actualizada', cargarConfiguracion)
    }
  }, [])

  const grupos = useMemo(() => {
    return configuraciones.reduce((acumulado, configuracion) => {
      const grupo = configuracion.grupo
      return {
        ...acumulado,
        [grupo]: [...(acumulado[grupo] ?? []), configuracion],
      }
    }, {})
  }, [configuraciones])

  const actualizarValor = (id, valor) => {
    setValores((actuales) => ({ ...actuales, [id]: valor }))
  }

  const guardarConfiguracion = async (configuracion) => {
    try {
      setGuardandoId(configuracion.id)
      await actualizarConfiguracionApi(configuracion.id, valores[configuracion.id])
      await cargarConfiguracion()
      await Swal.fire({
        title: 'Configuracion guardada',
        text: 'El parametro se actualizo correctamente.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch {
      await Swal.fire('Error', 'No se pudo guardar la configuracion.', 'error')
    } finally {
      setGuardandoId(null)
    }
  }

  const renderizarCampo = (configuracion) => {
    if (configuracion.tipo === 'booleano') {
      return (
        <select
          className={claseCampo}
          value={valores[configuracion.id] ?? 'false'}
          onChange={(evento) => actualizarValor(configuracion.id, evento.target.value)}
        >
          <option value="true">Activo</option>
          <option value="false">Inactivo</option>
        </select>
      )
    }

    return (
      <input
        className={claseCampo}
        type={configuracion.tipo === 'numero' ? 'number' : 'text'}
        value={valores[configuracion.id] ?? ''}
        onChange={(evento) => actualizarValor(configuracion.id, evento.target.value)}
      />
    )
  }

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Sistema
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Configuracion</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Parametros guardados y consultados desde el backend.</p>
          </div>
          <div className="flex size-16 items-center justify-center rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] text-[#0076bd]">
            <Settings size={24} />
          </div>
        </div>
      </Card>

      {Object.entries(grupos).map(([grupo, items]) => (
        <Card key={grupo} className="overflow-hidden">
          <div className="border-b border-[#d8e1ec] bg-[#f8fbff] p-7">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              {grupo}
            </span>
            <h2 className="mt-4 text-base font-bold capitalize text-[#26384f]">{grupo}</h2>
            <p className="mt-2 text-sm text-[#3e5b84]">Ajustes administrables desde MySQL.</p>
          </div>
          <div className="divide-y divide-[#e7edf5]">
            {items.map((configuracion) => (
              <div key={configuracion.id} className="grid gap-4 bg-white p-7 lg:grid-cols-[0.75fr_1fr_auto] lg:items-center">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]">{configuracion.etiqueta}</p>
                  <p className="mt-1 text-sm text-[#3e5b84]">{configuracion.descripcion}</p>
                </div>
                {renderizarCampo(configuracion)}
                <button
                  className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.20)] disabled:opacity-60"
                  type="button"
                  onClick={() => guardarConfiguracion(configuracion)}
                  disabled={guardandoId === configuracion.id}
                >
                  <Save size={16} />
                  Guardar
                </button>
              </div>
            ))}
          </div>
        </Card>
      ))}

      {configuraciones.length === 0 && (
        <Card className="p-7">
          <p className="text-sm font-semibold text-[#3e5b84]">No hay configuraciones disponibles.</p>
        </Card>
      )}
    </div>
  )
}

export default Configuracion
