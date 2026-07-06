import { Activity, MapPin, Phone, RadioTower, Truck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import Card from '../components/Card'
import StatusBadge from '../components/StatusBadge'
import { obtenerChoferesApi } from '../services/api'
import { socket } from '../services/trackingSocket'
import { adaptarChofer } from '../utils/adaptadoresDatos'

const metricasIniciales = [
  { etiqueta: 'Disponibles', valor: 0, detalle: 'Listos para ruta', tono: 'text-[#087a45]', fondo: 'bg-[#eafaf1]' },
  { etiqueta: 'En descanso', valor: 0, detalle: 'Fuera de operacion', tono: 'text-[#496486]', fondo: 'bg-[#f3f6fb]' },
  { etiqueta: 'Unidades', valor: 0, detalle: 'Con vehiculo asignado', tono: 'text-[#0076bd]', fondo: 'bg-[#eaf6ff]' },
]

function Choferes() {
  const [choferes, setChoferes] = useState([])

  useEffect(() => {
    async function cargarChoferes() {
      try {
        const datos = await obtenerChoferesApi()
        setChoferes(datos.choferes.map(adaptarChofer))
      } catch {
        setChoferes([])
      }
    }

    cargarChoferes()
    socket.connect()
    socket.emit('admin:join')
    socket.on('choferes:actualizados', cargarChoferes)

    return () => {
      socket.off('choferes:actualizados', cargarChoferes)
    }
  }, [])

  const choferesDisponibles = choferes.filter((chofer) => chofer.status === 'Disponible').length
  const choferesDescanso = choferes.filter((chofer) => chofer.status === 'Descanso').length
  const unidadesAsignadas = choferes.filter((chofer) => chofer.vehicle && chofer.vehicle !== 'Sin asignar').length
  const metricas = metricasIniciales.map((metrica) => {
    const valores = {
      Disponibles: choferesDisponibles,
      'En descanso': choferesDescanso,
      Unidades: unidadesAsignadas,
    }

    return { ...metrica, valor: valores[metrica.etiqueta] ?? 0 }
  })

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Personal
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Choferes registrados</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#496486]">
              Consulta disponibilidad, unidades asignadas y estado operativo del personal de reparto.
            </p>
          </div>
          <div className="w-full rounded-[18px] border border-[#cfe0ef] bg-[#f8fbff] p-4 md:w-44">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#496486]">Total</p>
              <span className="flex size-9 items-center justify-center rounded-[12px] bg-[#eaf6ff] text-[#0076bd]">
                <UserRound size={17} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-[#26384f]">{choferes.length}</p>
            <p className="mt-1 text-xs font-medium text-[#6b7f9b]">Choferes en sistema</p>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-3">
        {metricas.map((metrica) => (
          <Card key={metrica.etiqueta} className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#6b7f9b]">{metrica.etiqueta}</p>
                <p className="mt-3 text-2xl font-bold text-[#26384f]">{metrica.valor}</p>
                <p className="mt-1 text-sm text-[#496486]">{metrica.detalle}</p>
              </div>
              <span className={`flex size-11 items-center justify-center rounded-[14px] ${metrica.fondo} ${metrica.tono}`}>
                <Activity size={19} />
              </span>
            </div>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Operacion
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Directorio operativo</h2>
            <p className="mt-1 text-sm text-[#496486]">Informacion de contacto, unidad y seguimiento inicial.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#cfe0ef] bg-white px-3.5 py-2 text-xs font-semibold text-[#496486]">
            <span className="size-2.5 rounded-full bg-[#35d09f]" />
            Socket activo
          </div>
        </div>

        <section className="grid gap-4 p-5 xl:grid-cols-3">
        {choferes.map((chofer) => (
          <article key={chofer.id} className="rounded-[22px] border border-[#d8e1ec] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:border-[#b9d2ea] hover:shadow-[0_14px_28px_rgba(15,23,42,0.08)]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[16px] bg-[#eaf6ff] text-[#0076bd]">
                  <UserRound size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-[#26384f]">{chofer.name}</h3>
                  <div className="mt-1 flex items-center gap-2 text-sm text-[#496486]">
                    <Phone size={14} />
                    <span className="truncate">{chofer.phone}</span>
                  </div>
                </div>
              </div>
              <StatusBadge status={chofer.status} />
            </div>

            <div className="mt-5 grid gap-3 text-sm">
              <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">
                  <Truck size={14} className="text-[#0076bd]" />
                  Unidad
                </div>
                <p className="mt-2 font-semibold text-[#334155]">{chofer.vehicle}</p>
              </div>

              <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">
                  <MapPin size={14} className="text-[#0076bd]" />
                  Ultima ubicacion
                </div>
                <p className="mt-2 font-semibold text-[#334155]">{chofer.lastLocation}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-[16px] border border-[#d8e1ec] bg-[#fbfdff] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#496486]">
                <RadioTower size={15} className="text-[#0076bd]" />
                Esperando telemetria
              </div>
              <span className="rounded-full bg-[#eef4fa] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#6b7f9b]">
                GPS
              </span>
            </div>
          </article>
        ))}
        {choferes.length === 0 && (
          <div className="rounded-[22px] border border-dashed border-[#cfe0ef] bg-[#f8fbff] p-8 text-center xl:col-span-3">
            <span className="mx-auto flex size-12 items-center justify-center rounded-[16px] bg-[#eaf6ff] text-[#0076bd]">
              <UserRound size={20} />
            </span>
            <p className="mt-4 text-sm font-semibold text-[#385172]">No hay choferes registrados.</p>
            <p className="mt-1 text-sm text-[#6b7f9b]">Cuando agregues usuarios con rol chofer apareceran en esta seccion.</p>
          </div>
        )}
      </section>
      </Card>
    </div>
  )
}

export default Choferes
