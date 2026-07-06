import StatusBadge from '../StatusBadge'
import usePedidos from '../../hooks/usePedidos'

function TarjetaDetalle({ titulo, valor }) {
  return (
    <div className="rounded-[16px] border border-[#d8e1ec] bg-white p-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]">{titulo}</p>
      <p className="mt-2 break-words text-sm font-semibold text-[#334155]">{valor || 'Sin dato'}</p>
    </div>
  )
}

function ModalDetallePedido() {
  const {
    pedidoSeleccionado,
    modalDetalleActivo,
    cerrarModalDetalle,
    abrirModalEditar,
  } = usePedidos()

  if (!modalDetalleActivo || !pedidoSeleccionado) {
    return null
  }

  const detallesSolicitud = [
    ['Folio', pedidoSeleccionado.folio],
    ['Area solicitante', pedidoSeleccionado.area],
    ['Prioridad', pedidoSeleccionado.priority],
    ['Fecha de creacion', pedidoSeleccionado.createdAt],
  ]

  const detallesRuta = [
    ['Origen', pedidoSeleccionado.origin],
    ['Destino', pedidoSeleccionado.destination],
    ['Latitud destino', pedidoSeleccionado.destinationLatitude],
    ['Longitud destino', pedidoSeleccionado.destinationLongitude],
  ]

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#334155]/40 px-4 py-6">
      <section className="scrollbar-suave max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[26px] border border-[#d8e1ec] bg-white shadow-xl">
        <div className="border-b border-[#d8e1ec] bg-[#f8fbff] px-7 py-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Detalle
              </span>
              <h2 className="mt-4 text-xl font-bold text-[#26384f]">{pedidoSeleccionado.folio}</h2>
              <p className="mt-1 text-sm text-[#3e5b84]">Informacion completa del pedido seleccionado.</p>
            </div>
            <button className="rounded-[12px] border border-[#d8e1ec] bg-white px-3 py-2 text-sm font-bold text-[#385172] transition hover:border-[#b8c7d9]" type="button" onClick={cerrarModalDetalle}>
              Cerrar
            </button>
          </div>
        </div>

        <div className="space-y-6 p-7">
          <section className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Descripcion
            </span>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[#334155]">
              {pedidoSeleccionado.description || 'Sin descripcion'}
            </p>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
                Solicitud
              </span>
              <StatusBadge status={pedidoSeleccionado.status} />
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {detallesSolicitud.map(([titulo, valor]) => (
                <TarjetaDetalle key={titulo} titulo={titulo} valor={valor} />
              ))}
            </div>
          </section>

          <section className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fafc] p-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Ruta
            </span>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {detallesRuta.map(([titulo, valor]) => (
                <TarjetaDetalle key={titulo} titulo={titulo} valor={valor} />
              ))}
            </div>
          </section>

          <section className="grid gap-3 md:grid-cols-2">
            <TarjetaDetalle titulo="Chofer asignado" valor={pedidoSeleccionado.driver} />
            <div className="rounded-[16px] border border-[#d8e1ec] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#385172]">Estado</p>
              <div className="mt-2">
                <StatusBadge status={pedidoSeleccionado.status} />
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-[#e7edf5] pt-5 sm:flex-row sm:justify-end">
            <button className="rounded-[14px] border border-[#d8e1ec] bg-white px-5 py-3 text-sm font-bold text-[#385172] transition hover:border-[#b8c7d9]" type="button" onClick={cerrarModalDetalle}>
              Cerrar
            </button>
            <button
              className="rounded-[14px] bg-[#0076bd] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)]"
              type="button"
              onClick={() => {
                cerrarModalDetalle()
                abrirModalEditar(pedidoSeleccionado)
              }}
            >
              Editar pedido
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ModalDetallePedido
