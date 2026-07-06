import { ChevronLeft, ChevronRight } from 'lucide-react'

function Paginador({ paginaActual, totalRegistros, registrosPorPagina = 10, onCambiarPagina }) {
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / registrosPorPagina))
  const inicio = totalRegistros === 0 ? 0 : ((paginaActual - 1) * registrosPorPagina) + 1
  const fin = Math.min(paginaActual * registrosPorPagina, totalRegistros)
  const paginas = Array.from({ length: totalPaginas }, (_, indice) => indice + 1)
  const paginasVisibles = paginas.filter((pagina) => {
    if (totalPaginas <= 5) return true
    if (pagina === 1 || pagina === totalPaginas) return true
    return Math.abs(pagina - paginaActual) <= 1
  })

  const irAPagina = (pagina) => {
    const paginaSegura = Math.min(Math.max(pagina, 1), totalPaginas)
    onCambiarPagina(paginaSegura)
  }

  return (
    <div className="flex flex-col gap-4 border-t border-[#e7edf5] bg-[#fbfdff] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium text-[#6b7f9b]">
        Mostrando <span className="font-bold text-[#26384f]">{inicio}</span> a <span className="font-bold text-[#26384f]">{fin}</span> de <span className="font-bold text-[#26384f]">{totalRegistros}</span> registros
      </p>

      <div className="flex items-center gap-2">
        <button
          className="flex size-9 items-center justify-center rounded-[12px] border border-[#d8e1ec] bg-white text-[#496486] transition hover:border-[#9cc8e8] hover:text-[#0076bd] disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          onClick={() => irAPagina(paginaActual - 1)}
          disabled={paginaActual <= 1}
          aria-label="Pagina anterior"
        >
          <ChevronLeft size={17} />
        </button>

        {paginasVisibles.map((pagina, indice) => {
          const paginaAnterior = paginasVisibles[indice - 1]
          const mostrarSeparador = paginaAnterior && pagina - paginaAnterior > 1

          return (
            <div key={pagina} className="flex items-center gap-2">
              {mostrarSeparador && <span className="px-1 text-xs font-bold text-[#8aa0bc]">...</span>}
              <button
                className={`h-9 min-w-9 rounded-[12px] px-3 text-sm font-bold transition ${paginaActual === pagina ? 'bg-[#0076bd] text-white shadow-[0_10px_20px_rgba(0,118,189,0.18)]' : 'border border-[#d8e1ec] bg-white text-[#496486] hover:border-[#9cc8e8] hover:text-[#0076bd]'}`}
                type="button"
                onClick={() => irAPagina(pagina)}
              >
                {pagina}
              </button>
            </div>
          )
        })}

        <button
          className="flex size-9 items-center justify-center rounded-[12px] border border-[#d8e1ec] bg-white text-[#496486] transition hover:border-[#9cc8e8] hover:text-[#0076bd] disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          onClick={() => irAPagina(paginaActual + 1)}
          disabled={paginaActual >= totalPaginas}
          aria-label="Pagina siguiente"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}

export default Paginador
