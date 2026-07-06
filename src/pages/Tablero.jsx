import { ClipboardCheck, Clock3, MapPinned, Truck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import Card from '../components/Card'
import Paginador from '../components/Paginador'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { obtenerPedidosApi, obtenerResumenApi, obtenerRutasApi } from '../services/api'
import { socket } from '../services/trackingSocket'
import { adaptarPedido, adaptarRuta } from '../utils/adaptadoresDatos'

const registrosPorPagina = 10

function Tablero() {
  const [pedidos, setPedidos] = useState([])
  const [paginaPedidos, setPaginaPedidos] = useState(1)
  const [rutas, setRutas] = useState([])
  const [resumen, setResumen] = useState({
    pedidosActivos: 0,
    pedidosAlta: 0,
    choferesDisponibles: 0,
    rutasActivas: 0,
    tiempoPromedio: '0m',
  })
  const rutaActiva = rutas.find((ruta) => ruta.status === 'Activa')
  const totalPaginasPedidos = Math.max(1, Math.ceil(pedidos.length / registrosPorPagina))
  const paginaPedidosSegura = Math.min(paginaPedidos, totalPaginasPedidos)
  const pedidosPaginados = useMemo(() => {
    const inicio = (paginaPedidosSegura - 1) * registrosPorPagina
    return pedidos.slice(inicio, inicio + registrosPorPagina)
  }, [paginaPedidosSegura, pedidos])

  useEffect(() => {
    async function cargarTablero() {
      try {
        const [datosPedidos, datosRutas, datosResumen] = await Promise.all([
          obtenerPedidosApi(),
          obtenerRutasApi(),
          obtenerResumenApi(),
        ])

        setPedidos(datosPedidos.pedidos.map(adaptarPedido))
        setPaginaPedidos(1)
        setRutas(datosRutas.rutas.map(adaptarRuta))
        setResumen(datosResumen.resumen)
      } catch {
        setPedidos([])
        setRutas([])
      }
    }

    cargarTablero()
    socket.connect()
    socket.emit('admin:join')
    socket.on('pedidos:actualizados', cargarTablero)
    socket.on('rutas:actualizadas', cargarTablero)

    return () => {
      socket.off('pedidos:actualizados', cargarTablero)
      socket.off('rutas:actualizadas', cargarTablero)
    }
  }, [])

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              General
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Dashboard</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Vista general de pedidos, destinos, choferes y entregas activas.</p>
          </div>
          <div className="w-full rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-4 md:w-36">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">Activos</p>
            <p className="mt-3 text-2xl font-bold text-[#26384f]">{resumen.pedidosActivos}</p>
          </div>
        </div>
      </Card>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardCheck} label="Pedidos" value={resumen.pedidosActivos} detail={`${resumen.pedidosAlta} con prioridad alta`} />
        <StatCard icon={Truck} label="Choferes" value={resumen.choferesDisponibles} detail="Disponibles para asignacion" />
        <StatCard icon={MapPinned} label="Destinos" value={resumen.rutasActivas} detail="Rutas activas en operacion" />
        <StatCard icon={Clock3} label="Promedio" value={resumen.tiempoPromedio} detail="Tiempo estimado por entrega" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <div className="border-b border-[#d8e1ec] p-7">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Actividad
            </span>
            <h2 className="mt-4 text-base font-bold text-[#26384f]">Pedidos recientes</h2>
            <p className="mt-2 text-sm text-[#3e5b84]">Ultimos movimientos registrados en la operacion.</p>
          </div>
          <div className="p-7">
            <div className="overflow-hidden rounded-[22px] border border-[#d8e1ec]">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.24em] text-[#385172]">
                  <tr>
                    <th className="px-4 py-5">Folio</th>
                    <th className="px-4 py-5">Area</th>
                    <th className="px-4 py-5">Origen</th>
                    <th className="px-4 py-5">Destino</th>
                    <th className="px-4 py-5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7edf5]">
                  {pedidosPaginados.map((pedido) => (
                    <tr key={pedido.id}>
                      <td className="px-4 py-5 font-bold text-[#334155]">{pedido.folio}</td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.area}</td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.origin}</td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.destination}</td>
                      <td className="px-4 py-5"><StatusBadge status={pedido.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pedidos.length === 0 && (
                <div className="border-t border-[#e7edf5] bg-white p-6 text-center text-sm font-semibold text-[#3e5b84]">
                  No hay pedidos registrados.
                </div>
              )}
              {pedidos.length > 0 && (
                <Paginador
                  paginaActual={paginaPedidosSegura}
                  totalRegistros={pedidos.length}
                  registrosPorPagina={registrosPorPagina}
                  onCambiarPagina={setPaginaPedidos}
                />
              )}
            </div>
          </div>
        </Card>

        <Card className="p-7">
          <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
            Operacion
          </span>
          <h2 className="mt-4 text-base font-bold text-[#26384f]">Actividad de ruta</h2>
          <div className="mt-5 rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-[#334155]">{rutaActiva?.code ?? 'Sin ruta activa'}</p>
                <p className="mt-1 text-sm text-[#3e5b84]">{rutaActiva?.driver ?? 'Esperando asignacion'}</p>
              </div>
              <StatusBadge status={rutaActiva?.status ?? 'Programada'} />
            </div>
            <div className="mt-6 h-2 rounded-full bg-[#dce6f2]">
              <div className="h-2 rounded-full bg-[#0076bd]" style={{ width: `${rutaActiva?.progress ?? 0}%` }} />
            </div>
            <p className="mt-3 text-sm text-[#3e5b84]">{rutaActiva?.progress ?? 0}% completado - ETA {rutaActiva?.eta ?? 'Pendiente'}</p>
          </div>
        </Card>
      </section>
    </div>
  )
}

export default Tablero

