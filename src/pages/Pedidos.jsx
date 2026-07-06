import { Eye, Pencil, Plus, Search, Trash2, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import Card from '../components/Card'
import ModalDetallePedido from '../components/modales/ModalDetallePedido'
import ModalPedido from '../components/modales/ModalPedido'
import Paginador from '../components/Paginador'
import StatusBadge from '../components/StatusBadge'
import usePedidos from '../hooks/usePedidos'

const registrosPorPagina = 10

const recortarTexto = (texto = '', limite = 56) => {
  if (texto.length <= limite) {
    return texto
  }

  return `${texto.slice(0, limite).trim()}...`
}

function Pedidos() {
  const {
    pedidos,
    pedidosFiltrados,
    busqueda,
    cargando,
    error,
    setBusqueda,
    abrirModalCrear,
    abrirModalDetalle,
    abrirModalEditar,
    eliminarPedido,
  } = usePedidos()
  const [paginaActual, setPaginaActual] = useState(1)
  const totalPaginas = Math.max(1, Math.ceil(pedidosFiltrados.length / registrosPorPagina))
  const paginaSegura = Math.min(paginaActual, totalPaginas)
  const pedidosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * registrosPorPagina
    return pedidosFiltrados.slice(inicio, inicio + registrosPorPagina)
  }, [paginaSegura, pedidosFiltrados])

  const handleBuscarPedido = (evento) => {
    setPaginaActual(1)
    setBusqueda(evento.target.value)
  }

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Operacion
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Pedidos internos</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Administra solicitudes, prioridades, origenes y destinos.</p>
          </div>
          <div className="w-full rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-4 md:w-32">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">Pedidos</p>
            <p className="mt-3 text-2xl font-bold text-[#26384f]">{pedidos.length}</p>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-5 border-b border-[#d8e1ec] p-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Gestion
            </span>
            <h2 className="mt-4 text-base font-bold text-[#26384f]">Pedidos registrados</h2>
            <p className="mt-2 text-sm text-[#3e5b84]">Consulta informacion del pedido, origen, destino y estado actual.</p>
            {error && <p className="mt-2 text-sm font-semibold text-[#d91f4c]">{error}</p>}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8aa0bc]" size={16} />
              <input
                className="h-[46px] w-full rounded-[14px] border border-[#c8d5e5] bg-white pl-11 pr-4 text-sm text-[#3e5b84] outline-none transition focus:border-[#7ebfec] sm:w-80"
                placeholder="Buscar por folio, origen, area o destino"
                value={busqueda}
                onChange={handleBuscarPedido}
              />
            </div>
            <button className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)]" type="button" onClick={abrirModalCrear}>
              <Plus size={17} />
              Nuevo pedido
            </button>
          </div>
        </div>

        <div className="p-7">
          <div className="overflow-hidden rounded-[22px] border border-[#d8e1ec]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.24em] text-[#385172]">
                  <tr>
                    <th className="px-4 py-5">Pedido</th>
                    <th className="px-4 py-5">Descripcion</th>
                    <th className="px-4 py-5">Origen</th>
                    <th className="px-4 py-5">Destino</th>
                    <th className="px-4 py-5">Area</th>
                    <th className="px-4 py-5">Estado</th>
                    <th className="px-4 py-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7edf5]">
                  {pedidosPaginados.map((pedido) => (
                    <tr key={pedido.id} className="bg-white">
                      <td className="px-4 py-5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 items-center justify-center rounded-[12px] bg-[#eef8ff] text-[#0076bd]">
                            <Truck size={18} />
                          </span>
                          <div>
                            <p className="font-bold text-[#334155]">{pedido.folio}</p>
                            <p className="mt-1 text-xs text-[#3e5b84]">{pedido.priority}</p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[260px] px-4 py-5 text-[#334155]">
                        <span className="cursor-help" title={pedido.description}>{recortarTexto(pedido.description)}</span>
                      </td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.origin}</td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.destination}</td>
                      <td className="px-4 py-5 text-[#334155]">{pedido.area}</td>
                      <td className="px-4 py-5"><StatusBadge status={pedido.status} /></td>
                      <td className="px-4 py-5">
                        <div className="flex justify-end gap-2">
                          <button className="flex size-9 items-center justify-center rounded-[11px] border border-[#a9dcff] bg-[#eef8ff] text-[#0076bd]" type="button" onClick={() => abrirModalDetalle(pedido)}><Eye size={16} /></button>
                          <button className="flex size-9 items-center justify-center rounded-[11px] border border-[#d8e1ec] bg-white text-[#385172]" type="button" onClick={() => abrirModalEditar(pedido)}><Pencil size={16} /></button>
                          <button className="flex size-9 items-center justify-center rounded-[11px] border border-[#ffc4d0] bg-[#fff0f3] text-[#d91f4c]" type="button" onClick={() => eliminarPedido(pedido)}><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pedidosFiltrados.length === 0 && (
              <div className="bg-white p-8 text-center text-sm font-semibold text-[#3e5b84]">
                {cargando ? 'Cargando pedidos...' : 'No se encontraron pedidos.'}
              </div>
            )}
            {pedidosFiltrados.length > 0 && (
              <Paginador
                paginaActual={paginaSegura}
                totalRegistros={pedidosFiltrados.length}
                registrosPorPagina={registrosPorPagina}
                onCambiarPagina={setPaginaActual}
              />
            )}
          </div>
        </div>
      </Card>

      <ModalPedido />
      <ModalDetallePedido />
    </div>
  )
}

export default Pedidos
