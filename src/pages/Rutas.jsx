import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import Card from '../components/Card'
import StatusBadge from '../components/StatusBadge'
import { obtenerRutasApi } from '../services/api'
import { socket } from '../services/trackingSocket'
import { adaptarRuta } from '../utils/adaptadoresDatos'

function Rutas() {
  const [rutas, setRutas] = useState([])

  useEffect(() => {
    async function cargarRutas() {
      try {
        const datos = await obtenerRutasApi()
        setRutas(datos.rutas.map(adaptarRuta))
      } catch {
        setRutas([])
      }
    }

    cargarRutas()
    socket.connect()
    socket.emit('admin:join')
    socket.on('rutas:actualizadas', cargarRutas)

    return () => {
      socket.off('rutas:actualizadas', cargarRutas)
    }
  }, [])

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Logistica
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Rutas de trabajo</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Agrupa pedidos, asigna choferes y monitorea el avance del recorrido.</p>
          </div>
          <button className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)]" type="button">
            <Plus size={17} />
            Nueva ruta
          </button>
        </div>
      </Card>

      <section className="grid gap-5 xl:grid-cols-3">
        {rutas.map((ruta) => (
          <Card key={ruta.id} className="p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#26384f]">{ruta.code}</h2>
                <p className="mt-2 text-sm text-[#3e5b84]">{ruta.vehicle}</p>
              </div>
              <StatusBadge status={ruta.status} />
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
              {[
                ['Chofer', ruta.driver],
                ['Pedidos', ruta.orders],
                ['ETA', ruta.eta],
                ['Avance', `${ruta.progress}%`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-4">
                  <dt className="text-xs text-[#3e5b84]">{label}</dt>
                  <dd className="mt-1 font-semibold text-[#334155]">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 h-2 rounded-full bg-[#dce6f2]">
              <div className="h-2 rounded-full bg-[#0076bd]" style={{ width: `${ruta.progress}%` }} />
            </div>
          </Card>
        ))}
        {rutas.length === 0 && (
          <Card className="p-7 xl:col-span-3">
            <p className="text-sm font-semibold text-[#3e5b84]">No hay rutas registradas.</p>
          </Card>
        )}
      </section>
    </div>
  )
}

export default Rutas

