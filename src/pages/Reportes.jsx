import { Activity, BarChart3, ClipboardCheck, Clock3, Droplets, FileSpreadsheet, FileText, Fuel, PackageCheck, TrendingUp, Truck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import Card from '../components/Card'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { obtenerReportesApi } from '../services/api'
import { socket } from '../services/trackingSocket'

const resumenInicial = {
  totalPedidos: 0,
  pedidosEntregados: 0,
  pedidosCancelados: 0,
  pedidosActivos: 0,
  totalDestinos: 0,
  destinosActivos: 0,
  totalOrigenes: 0,
  origenesActivos: 0,
  totalChoferes: 0,
  promedioPedidosDia: 0,
  kilometrosRecorridos: 0,
  litrosEstimados: 0,
  rendimientoCombustible: 0,
  tiempoSitioHoras: 0,
}

function obtenerSemanaActual() {
  const fecha = new Date()
  fecha.setHours(0, 0, 0, 0)
  fecha.setDate(fecha.getDate() + 4 - (fecha.getDay() || 7))
  const inicioAnio = new Date(fecha.getFullYear(), 0, 1)

  return Math.ceil((((fecha - inicioAnio) / 86400000) + 1) / 7)
}

function obtenerPorcentaje(valor, total) {
  if (!total) return 0
  return Math.round((valor / total) * 100)
}

function obtenerFechaReporte() {
  return new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

function descargarArchivo(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(url)
}

function construirFilasTabla(filas) {
  return filas
    .map((fila) => `
      <tr>
        ${fila.map((celda) => `<td>${celda ?? ''}</td>`).join('')}
      </tr>
    `)
    .join('')
}

function construirTablaReporte(titulo, encabezados, filas) {
  return `
    <h2>${titulo}</h2>
    <table>
      <thead>
        <tr>${encabezados.map((encabezado) => `<th>${encabezado}</th>`).join('')}</tr>
      </thead>
      <tbody>${construirFilasTabla(filas)}</tbody>
    </table>
  `
}

function BarraReporte({ etiqueta, total, porcentaje, children }) {
  return (
    <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#334155]">{etiqueta}</p>
          <p className="mt-1 text-xs font-medium text-[#6b7f9b]">{porcentaje}% del total</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {children}
          <span className="text-lg font-bold text-[#26384f]">{total}</span>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e7edf5]">
        <div className="h-full rounded-full bg-[#0076bd]" style={{ width: `${Math.min(porcentaje, 100)}%` }} />
      </div>
    </div>
  )
}

function TooltipGrafica({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null
  }

  return (
    <div className="rounded-[14px] border border-[#0f766e]/20 bg-[#0f766e] px-4 py-3 text-white shadow-[0_14px_32px_rgba(15,118,110,0.25)]">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">{label}</p>
      <div className="mt-2 space-y-1">
        {payload.map((item) => (
          <p key={item.dataKey} className="text-sm font-semibold">
            {item.name}: {Number(item.value ?? 0).toLocaleString('es-MX')}
          </p>
        ))}
      </div>
    </div>
  )
}

function EncabezadoGrafica({ etiqueta, titulo, detalle, children }) {
  return (
    <div className="flex flex-col gap-4 border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5 md:flex-row md:items-center md:justify-between">
      <div>
        <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
          {etiqueta}
        </span>
        <h2 className="mt-3 text-lg font-bold text-[#26384f]">{titulo}</h2>
        <p className="mt-1 text-sm text-[#496486]">{detalle}</p>
      </div>
      {children}
    </div>
  )
}

function GraficaPedidosOperativa({
  datos,
  tipoGrafica,
  setTipoGrafica,
  filtros,
  semanaSeleccionada,
  setSemanaSeleccionada,
  anioSeleccionado,
  setAnioSeleccionado
}) {
  const esSemanal = tipoGrafica === 'semanal'

  return (
    <Card className="overflow-hidden">
      <EncabezadoGrafica
        etiqueta={esSemanal ? 'Semana' : 'Meses'}
        titulo={esSemanal ? 'Pedidos por dia' : 'Tendencia mensual'}
        detalle={esSemanal ? 'Pedidos creados contra entregados durante la semana seleccionada.' : 'Pedidos creados contra entregados durante el año seleccionado.'}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-[14px] border border-[#d8e1ec] bg-[#eef4fa] p-1">
            {[
              ['semanal', 'Semanal'],
              ['mensual', 'Mensual']
            ].map(([id, label]) => (
              <button
                key={id}
                className={`rounded-[11px] px-4 py-2 text-xs font-bold transition ${tipoGrafica === id ? 'bg-[#10b981] text-white shadow-[0_8px_18px_rgba(16,185,129,0.24)]' : 'text-[#496486]'}`}
                type="button"
                onClick={() => setTipoGrafica(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {esSemanal && (
            <select
              className="h-10 rounded-[13px] border border-[#cfe0ef] bg-white px-3 text-xs font-bold text-[#334155] outline-none"
              value={semanaSeleccionada}
              onChange={(evento) => setSemanaSeleccionada(Number(evento.target.value))}
            >
              {filtros.semanas.map((semana) => (
                <option key={semana} value={semana}>Semana {semana}</option>
              ))}
            </select>
          )}
          <select
            className="h-10 rounded-[13px] border border-[#cfe0ef] bg-white px-3 text-xs font-bold text-[#334155] outline-none"
            value={anioSeleccionado}
            onChange={(evento) => setAnioSeleccionado(Number(evento.target.value))}
          >
            {filtros.anios.map((anio) => (
              <option key={anio} value={anio}>{anio}</option>
            ))}
          </select>
        </div>
      </EncabezadoGrafica>
      <div className="h-[360px] p-5">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={datos} margin={{ top: 10, right: 18, left: -15, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="nombre" tick={{ fill: '#1e293b', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#d8e1ec' }} tickLine={false} />
            <YAxis tick={{ fill: '#1e293b', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip content={<TooltipGrafica />} />
            <Legend verticalAlign="top" align="center" iconType="circle" wrapperStyle={{ color: '#1e293b', fontWeight: 700, fontSize: 12, paddingBottom: 14 }} />
            <Line name={esSemanal ? 'Entregados del dia' : 'Entregados del mes'} type="monotone" dataKey="entregados" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} activeDot={{ r: 6 }} />
            <Line name={esSemanal ? 'Pedidos del dia' : 'Pedidos del mes'} type="monotone" dataKey="pedidos" stroke="#ef4444" strokeWidth={3} strokeDasharray="6 6" dot={{ r: 4, fill: '#ef4444' }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mx-5 mb-5 rounded-[16px] border border-[#bfdbfe] bg-[#eff6ff] p-4 text-sm leading-6 text-[#1d4ed8]">
        La linea verde muestra los pedidos entregados. La linea roja punteada muestra los pedidos creados en el periodo seleccionado.
      </div>
    </Card>
  )
}

function RankingRendimientoChoferes({ datos }) {
  const choferesVisibles = datos.slice(0, 5)
  const maxEntregados = Math.max(...choferesVisibles.map((chofer) => Number(chofer.entregados) || 0), 1)

  return (
    <Card className="overflow-hidden">
      <EncabezadoGrafica
        etiqueta="Choferes"
        titulo="Rendimiento operativo"
        detalle="Lectura ejecutiva por entregas, avance y consumo estimado."
      />
      <div className="space-y-4 p-5">
        {choferesVisibles.map((chofer, indice) => {
          const entregados = Number(chofer.entregados) || 0
          const pedidos = Number(chofer.pedidos) || 0
          const avanceEntrega = pedidos > 0 ? Math.round((entregados / pedidos) * 100) : 0
          const anchoReferencia = Math.max(8, Math.round((entregados / maxEntregados) * 100))
          const inicial = chofer.nombre?.trim()?.charAt(0)?.toUpperCase() || 'C'

          return (
            <div key={chofer.id} className="rounded-[20px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-[16px] bg-[#eaf6ff] text-sm font-bold text-[#0076bd]">
                    {inicial}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-[#26384f]">{chofer.nombre}</p>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#6b7f9b]">
                        #{indice + 1}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#6b7f9b]">{chofer.vehiculo ?? 'Sin unidad asignada'}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-bold text-[#26384f]">{entregados}</p>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6b7f9b]">Entregados</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#496486]">
                  <span>Avance de entregas</span>
                  <span>{avanceEntrega}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7edf5]">
                  <div className="h-full rounded-full bg-[#10b981]" style={{ width: `${Math.min(anchoReferencia, 100)}%` }} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-[14px] border border-[#d8e1ec] bg-white px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6b7f9b]">Pedidos</p>
                  <p className="mt-1 text-sm font-bold text-[#26384f]">{pedidos}</p>
                </div>
                <div className="rounded-[14px] border border-[#d8e1ec] bg-white px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6b7f9b]">Km</p>
                  <p className="mt-1 text-sm font-bold text-[#26384f]">{chofer.kilometros} km</p>
                </div>
                <div className="rounded-[14px] border border-[#d8e1ec] bg-white px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6b7f9b]">Litros</p>
                  <p className="mt-1 text-sm font-bold text-[#26384f]">{chofer.litros} L</p>
                </div>
              </div>
            </div>
          )
        })}

        {choferesVisibles.length === 0 && (
          <div className="rounded-[18px] border border-dashed border-[#cfe0ef] bg-[#f8fbff] p-8 text-center">
            <p className="text-sm font-semibold text-[#385172]">Aun no hay rendimiento para mostrar.</p>
            <p className="mt-1 text-sm text-[#6b7f9b]">Aparecera cuando existan choferes con pedidos o historial GPS.</p>
          </div>
        )}
      </div>
    </Card>
  )
}

function Reportes() {
  const anioActual = new Date().getFullYear()
  const [resumen, setResumen] = useState(resumenInicial)
  const [pedidosPorEstado, setPedidosPorEstado] = useState([])
  const [pedidosPorPrioridad, setPedidosPorPrioridad] = useState([])
  const [catalogosOperacion, setCatalogosOperacion] = useState([])
  const [ultimosPedidos, setUltimosPedidos] = useState([])
  const [serieSemanal, setSerieSemanal] = useState([])
  const [serieMensual, setSerieMensual] = useState([])
  const [rendimientoChoferes, setRendimientoChoferes] = useState([])
  const [tipoGrafica, setTipoGrafica] = useState('semanal')
  const [semanaSeleccionada, setSemanaSeleccionada] = useState(obtenerSemanaActual)
  const [anioSeleccionado, setAnioSeleccionado] = useState(anioActual)
  const [filtrosDisponibles, setFiltrosDisponibles] = useState({
    semana: obtenerSemanaActual(),
    anio: anioActual,
    semanas: Array.from({ length: 53 }, (_, indice) => indice + 1),
    anios: Array.from({ length: 6 }, (_, indice) => anioActual - indice),
  })
  const [cargando, setCargando] = useState(true)

  const cargarReportes = useCallback(async () => {
    try {
      setCargando(true)
      const datos = await obtenerReportesApi({ anio: anioSeleccionado, semana: semanaSeleccionada })
      setResumen({ ...resumenInicial, ...datos.resumen })
      setPedidosPorEstado(datos.pedidosPorEstado ?? [])
      setPedidosPorPrioridad(datos.pedidosPorPrioridad ?? [])
      setCatalogosOperacion(datos.catalogosOperacion ?? [])
      setUltimosPedidos(datos.ultimosPedidos ?? [])
      setSerieSemanal(datos.serieSemanal ?? [])
      setSerieMensual(datos.serieMensual ?? [])
      setRendimientoChoferes(datos.rendimientoChoferes ?? [])
      setFiltrosDisponibles((actuales) => ({ ...actuales, ...(datos.filtros ?? {}) }))
    } catch {
      setResumen(resumenInicial)
      setPedidosPorEstado([])
      setPedidosPorPrioridad([])
      setCatalogosOperacion([])
      setUltimosPedidos([])
      setSerieSemanal([])
      setSerieMensual([])
      setRendimientoChoferes([])
    } finally {
      setCargando(false)
    }
  }, [anioSeleccionado, semanaSeleccionada])

  useEffect(() => {
    const cargaInicial = setTimeout(cargarReportes, 0)

    socket.connect()
    socket.emit('admin:join')
    socket.on('pedidos:actualizados', cargarReportes)
    socket.on('destinos:actualizados', cargarReportes)
    socket.on('origenes:actualizados', cargarReportes)
    socket.on('choferes:actualizados', cargarReportes)

    return () => {
      clearTimeout(cargaInicial)
      socket.off('pedidos:actualizados', cargarReportes)
      socket.off('destinos:actualizados', cargarReportes)
      socket.off('origenes:actualizados', cargarReportes)
      socket.off('choferes:actualizados', cargarReportes)
    }
  }, [cargarReportes])

  const porcentajeEntrega = resumen.totalPedidos > 0
    ? Math.round((resumen.pedidosEntregados / resumen.totalPedidos) * 100)
    : 0
  const pedidosSinCerrar = Math.max(resumen.totalPedidos - resumen.pedidosEntregados - resumen.pedidosCancelados, 0)
  const filasResumen = [
    ['Total pedidos', resumen.totalPedidos],
    ['Pedidos activos', resumen.pedidosActivos],
    ['Pedidos entregados', resumen.pedidosEntregados],
    ['Pedidos cancelados', resumen.pedidosCancelados],
    ['Total destinos', resumen.totalDestinos],
    ['Destinos activos', resumen.destinosActivos],
    ['Total origenes', resumen.totalOrigenes],
    ['Origenes activos', resumen.origenesActivos],
    ['Total choferes', resumen.totalChoferes],
    ['Porcentaje de entrega', `${porcentajeEntrega}%`],
    ['Promedio pedidos por dia', resumen.promedioPedidosDia],
    ['Kilometros recorridos', resumen.kilometrosRecorridos],
    ['Litros estimados', resumen.litrosEstimados],
    ['Rendimiento base km/l', resumen.rendimientoCombustible],
    ['Tiempo en sitio horas', resumen.tiempoSitioHoras],
  ]
  const filasPedidosEstado = pedidosPorEstado.map((item) => [item.nombre, item.total, `${obtenerPorcentaje(item.total, resumen.totalPedidos)}%`])
  const filasPedidosPrioridad = pedidosPorPrioridad.map((item) => [item.nombre, item.total, `${obtenerPorcentaje(item.total, resumen.totalPedidos)}%`])
  const filasCatalogosOperacion = catalogosOperacion.map((item) => [item.nombre, item.total, item.activos, item.inactivos])
  const filasUltimosPedidos = ultimosPedidos.map((pedido) => [
    pedido.folio,
    pedido.areaSolicitante,
    pedido.chofer?.nombre ?? 'Sin asignar',
    pedido.prioridad,
    pedido.estado,
  ])
  const filasRendimientoChoferes = rendimientoChoferes.map((chofer) => [
    chofer.nombre,
    chofer.vehiculo ?? 'Sin unidad',
    chofer.pedidos,
    chofer.entregados,
    `${chofer.kilometros} km`,
    `${chofer.litros} L`,
  ])
  const esReporteSemanal = tipoGrafica === 'semanal'
  const tituloPeriodoReporte = esReporteSemanal
    ? `Pedidos por dia - Semana ${semanaSeleccionada} de ${anioSeleccionado}`
    : `Pedidos por mes - ${anioSeleccionado}`
  const encabezadosPeriodoReporte = esReporteSemanal
    ? ['Dia', 'Pedidos del dia', 'Entregados del dia']
    : ['Mes', 'Pedidos del mes', 'Entregados del mes', 'Cancelados del mes']
  const filasPeriodoReporte = (esReporteSemanal ? serieSemanal : serieMensual).map((item) => {
    if (esReporteSemanal) {
      return [item.nombre, item.pedidos, item.entregados]
    }

    return [item.nombre, item.pedidos, item.entregados, item.cancelados ?? 0]
  })

  function construirHtmlReporte() {
    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Reporte operativo RutaControl</title>
          <style>
            body { font-family: Arial, sans-serif; color: #26384f; margin: 28px; }
            header { border-bottom: 1px solid #d8e1ec; margin-bottom: 22px; padding-bottom: 18px; }
            .marca { color: #0076bd; font-size: 11px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; }
            h1 { font-size: 24px; margin: 10px 0 6px; }
            h2 { color: #26384f; font-size: 16px; margin: 24px 0 10px; }
            p { color: #496486; font-size: 12px; margin: 0; }
            table { border-collapse: collapse; width: 100%; margin-bottom: 10px; }
            th { background: #f4f7fb; color: #496486; font-size: 11px; letter-spacing: 0.12em; text-align: left; text-transform: uppercase; }
            th, td { border: 1px solid #d8e1ec; padding: 10px; font-size: 12px; }
            td { color: #334155; }
            @media print { button { display: none; } body { margin: 18px; } }
          </style>
        </head>
        <body>
          <header>
            <div class="marca">Optimex - Control de Rutas</div>
            <h1>Reporte operativo</h1>
            <p>Generado el ${obtenerFechaReporte()} - ${esReporteSemanal ? `Semana ${semanaSeleccionada}` : `Anio ${anioSeleccionado}`}</p>
          </header>
          ${construirTablaReporte('Resumen general', ['Indicador', 'Valor'], filasResumen)}
          ${construirTablaReporte(tituloPeriodoReporte, encabezadosPeriodoReporte, filasPeriodoReporte)}
          ${construirTablaReporte('Pedidos por estado', ['Estado', 'Total', 'Participacion'], filasPedidosEstado)}
          ${construirTablaReporte('Pedidos por prioridad', ['Prioridad', 'Total', 'Participacion'], filasPedidosPrioridad)}
          ${construirTablaReporte('Catalogos de operacion', ['Catalogo', 'Total', 'Activos', 'Inactivos'], filasCatalogosOperacion)}
          ${construirTablaReporte('Rendimiento por chofer', ['Chofer', 'Unidad', 'Pedidos', 'Entregados', 'Kilometros', 'Litros estimados'], filasRendimientoChoferes)}
          ${construirTablaReporte('Ultimos pedidos', ['Folio', 'Area', 'Chofer', 'Prioridad', 'Estado'], filasUltimosPedidos)}
        </body>
      </html>
    `
  }

  function descargarExcel() {
    const contenido = construirHtmlReporte()
    descargarArchivo(`reporte-operativo-${obtenerFechaReporte().replaceAll('/', '-')}.xls`, contenido, 'application/vnd.ms-excel;charset=utf-8')
  }

  function descargarPdf() {
    const ventana = window.open('', '_blank', 'width=1100,height=800')

    if (!ventana) {
      window.alert('El navegador bloqueo la ventana del PDF. Permite ventanas emergentes para descargar el reporte.')
      return
    }

    ventana.document.write(construirHtmlReporte())
    ventana.document.close()
    ventana.focus()
    ventana.print()
  }

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Sistema
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Reportes operativos</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#496486]">
              Indicadores en tiempo real generados con pedidos, choferes y movimientos registrados en el backend.
            </p>
          </div>
          <div className="w-full rounded-[20px] border border-[#cfe0ef] bg-[#f8fbff] p-4 md:w-64">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#496486]">Entrega</p>
              <span className="flex size-9 items-center justify-center rounded-[12px] bg-[#eaf6ff] text-[#0076bd]">
                <TrendingUp size={17} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-[#26384f]">{porcentajeEntrega}%</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e7edf5]">
              <div className="h-full rounded-full bg-[#0076bd]" style={{ width: `${porcentajeEntrega}%` }} />
            </div>
            <p className="mt-3 text-xs font-medium text-[#6b7f9b]">{resumen.pedidosEntregados} de {resumen.totalPedidos} pedidos entregados</p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-[14px] bg-[#eaf6ff] text-[#0076bd]">
              <FileText size={18} />
            </span>
            <div>
              <p className="text-sm font-bold text-[#26384f]">Exportar reporte operativo</p>
              <p className="mt-1 text-xs font-medium text-[#6b7f9b]">Descarga la informacion actual en Excel o genera una version imprimible en PDF.</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={descargarExcel}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,118,189,0.18)] transition hover:bg-[#006aa8]"
            >
              <FileSpreadsheet size={17} />
              Descargar Excel
            </button>
            <button
              type="button"
              onClick={descargarPdf}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[14px] border border-[#cfe0ef] bg-white px-5 text-sm font-bold text-[#334155] transition hover:bg-[#f8fbff]"
            >
              <FileText size={17} />
              Descargar PDF
            </button>
          </div>
        </div>
      </Card>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={ClipboardCheck} label="Pedidos" value={resumen.totalPedidos} detail={`${resumen.pedidosActivos} activos`} />
        <StatCard icon={PackageCheck} label="Entregados" value={resumen.pedidosEntregados} detail={`${resumen.pedidosCancelados} cancelados`} />
        <StatCard icon={BarChart3} label="Prom. diario" value={resumen.promedioPedidosDia} detail="Pedidos por dia" />
        <StatCard icon={Fuel} label="Combustible" value={`${resumen.litrosEstimados} L`} detail={`${resumen.kilometrosRecorridos} km GPS`} />
        <StatCard icon={Truck} label="Choferes" value={resumen.totalChoferes} detail="Registrados como chofer" />
      </section>

      <section>
        <GraficaPedidosOperativa
          datos={tipoGrafica === 'semanal' ? serieSemanal : serieMensual}
          tipoGrafica={tipoGrafica}
          setTipoGrafica={setTipoGrafica}
          filtros={filtrosDisponibles}
          semanaSeleccionada={semanaSeleccionada}
          setSemanaSeleccionada={setSemanaSeleccionada}
          anioSeleccionado={anioSeleccionado}
          setAnioSeleccionado={setAnioSeleccionado}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_0.95fr]">
        <RankingRendimientoChoferes datos={rendimientoChoferes} />

        <Card className="overflow-hidden">
          <EncabezadoGrafica
            etiqueta="Rendimiento"
            titulo="Consumo y productividad"
            detalle="Metricas estimadas con GPS, entregas y tiempo en sitio."
          />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <div className="rounded-[20px] border border-[#d8e1ec] bg-[#f8fbff] p-5">
              <span className="flex size-11 items-center justify-center rounded-[14px] bg-[#eaf6ff] text-[#0076bd]">
                <Fuel size={19} />
              </span>
              <p className="mt-5 text-3xl font-bold text-[#26384f]">{resumen.rendimientoCombustible}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">km por litro base</p>
              <p className="mt-3 text-sm leading-6 text-[#496486]">Rendimiento usado para estimar consumo mientras no exista captura real de cargas.</p>
            </div>
            <div className="rounded-[20px] border border-[#d8e1ec] bg-[#f8fbff] p-5">
              <span className="flex size-11 items-center justify-center rounded-[14px] bg-[#eafaf1] text-[#087a45]">
                <Clock3 size={19} />
              </span>
              <p className="mt-5 text-3xl font-bold text-[#26384f]">{resumen.tiempoSitioHoras} h</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">Tiempo en sitio</p>
              <p className="mt-3 text-sm leading-6 text-[#496486]">Suma de tiempos desde llegada hasta finalizacion de pedidos.</p>
            </div>
            <div className="rounded-[20px] border border-[#d8e1ec] bg-[#f8fbff] p-5 md:col-span-2">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#fff7e8] text-[#b66a00]">
                  <Droplets size={19} />
                </span>
                <div>
                  <p className="text-lg font-bold text-[#26384f]">{resumen.litrosEstimados} litros estimados</p>
                  <p className="mt-1 text-sm leading-6 text-[#496486]">
                    Calculado con {resumen.kilometrosRecorridos} km aproximados de GPS y rendimiento base de {resumen.rendimientoCombustible} km/l.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <Card className="overflow-hidden">
        <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
          <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
            Choferes
          </span>
          <h2 className="mt-3 text-lg font-bold text-[#26384f]">Productividad por chofer</h2>
          <p className="mt-1 text-sm text-[#496486]">Pedidos, entregas, kilometraje y combustible estimado por unidad.</p>
        </div>
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[760px] overflow-hidden rounded-[18px] text-left text-sm">
            <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              <tr>
                <th className="px-4 py-5">Chofer</th>
                <th className="px-4 py-5">Unidad</th>
                <th className="px-4 py-5">Pedidos</th>
                <th className="px-4 py-5">Entregados</th>
                <th className="px-4 py-5">Km GPS</th>
                <th className="px-4 py-5">Litros</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7edf5] border-x border-b border-[#e7edf5]">
              {rendimientoChoferes.map((chofer) => (
                <tr key={chofer.id} className="transition hover:bg-[#f8fbff]">
                  <td className="px-4 py-5 font-bold text-[#26384f]">{chofer.nombre}</td>
                  <td className="px-4 py-5 text-[#496486]">{chofer.vehiculo ?? 'Sin unidad'}</td>
                  <td className="px-4 py-5 text-[#496486]">{chofer.pedidos}</td>
                  <td className="px-4 py-5 text-[#087a45]">{chofer.entregados}</td>
                  <td className="px-4 py-5 text-[#496486]">{chofer.kilometros} km</td>
                  <td className="px-4 py-5 text-[#496486]">{chofer.litros} L</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rendimientoChoferes.length === 0 && (
            <div className="rounded-[18px] border border-dashed border-[#cfe0ef] bg-[#f8fbff] p-8 text-center">
              <p className="text-sm font-semibold text-[#385172]">Aun no hay rendimiento para mostrar.</p>
              <p className="mt-1 text-sm text-[#6b7f9b]">Aparecera cuando existan choferes con pedidos o historial GPS.</p>
            </div>
          )}
        </div>
      </Card>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_0.95fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Pedidos
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Estado general de pedidos</h2>
            <p className="mt-1 text-sm text-[#496486]">Distribucion actual de la operacion por etapa.</p>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {pedidosPorEstado.map((item) => (
              <BarraReporte
                key={item.nombre}
                etiqueta={item.nombre}
                total={item.total}
                porcentaje={obtenerPorcentaje(item.total, resumen.totalPedidos)}
              >
                <StatusBadge status={item.nombre} />
              </BarraReporte>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Prioridad
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Carga por prioridad</h2>
            <p className="mt-1 text-sm text-[#496486]">Lectura rapida para anticipar urgencias.</p>
          </div>
          <div className="space-y-4 p-5">
            {pedidosPorPrioridad.map((item, index) => {
              const porcentaje = obtenerPorcentaje(item.total, resumen.totalPedidos)
              const colores = ['bg-[#fff7e8] text-[#b66a00]', 'bg-[#eaf6ff] text-[#0076bd]', 'bg-[#eafaf1] text-[#087a45]']

              return (
                <div key={item.nombre} className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${colores[index] ?? colores[1]}`}>
                      {item.nombre}
                    </span>
                    <span className="text-lg font-bold text-[#26384f]">{item.total}</span>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e7edf5]">
                    <div className="h-full rounded-full bg-[#0076bd]" style={{ width: `${porcentaje}%` }} />
                  </div>
                  <p className="mt-2 text-xs font-medium text-[#6b7f9b]">{porcentaje}% de los pedidos</p>
                </div>
              )
            })}
          </div>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Catalogos
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Destinos y origenes</h2>
            <p className="mt-1 text-sm text-[#496486]">Resumen de ubicaciones guardadas para crear pedidos.</p>
          </div>
          <div className="space-y-3 p-5">
            {catalogosOperacion.map((item) => (
              <div key={item.nombre} className="flex items-center justify-between rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
                <div>
                  <p className="text-sm font-bold text-[#26384f]">{item.nombre}</p>
                  <p className="mt-2 text-xs font-medium text-[#6b7f9b]">{item.activos} activos - {item.inactivos} inactivos</p>
                </div>
                <span className="rounded-full bg-[#eaf6ff] px-3 py-1 text-sm font-bold text-[#0076bd]">{item.total}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5">
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Lectura rapida
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Salud de la operacion</h2>
            <p className="mt-1 text-sm text-[#496486]">Indicadores clave para tomar decisiones sin abrir cada modulo.</p>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-3">
            <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
              <span className="flex size-10 items-center justify-center rounded-[13px] bg-[#eaf6ff] text-[#0076bd]">
                <Clock3 size={18} />
              </span>
              <p className="mt-4 text-2xl font-bold text-[#26384f]">{pedidosSinCerrar}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">Sin cerrar</p>
            </div>
            <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
              <span className="flex size-10 items-center justify-center rounded-[13px] bg-[#eafaf1] text-[#087a45]">
                <PackageCheck size={18} />
              </span>
              <p className="mt-4 text-2xl font-bold text-[#26384f]">{resumen.pedidosEntregados}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">Cerrados</p>
            </div>
            <div className="rounded-[18px] border border-[#d8e1ec] bg-[#f8fbff] p-4">
              <span className="flex size-10 items-center justify-center rounded-[13px] bg-[#fff7e8] text-[#b66a00]">
                <Activity size={18} />
              </span>
              <p className="mt-4 text-2xl font-bold text-[#26384f]">{resumen.pedidosActivos}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-[#6b7f9b]">Activos</p>
            </div>
          </div>
        </Card>
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#d8e1ec] bg-[#fbfdff] px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              Historial
            </span>
            <h2 className="mt-3 text-lg font-bold text-[#26384f]">Ultimos pedidos</h2>
            <p className="mt-1 text-sm text-[#496486]">Movimientos recientes guardados en MySQL.</p>
          </div>
          <div className="rounded-full border border-[#cfe0ef] bg-white px-4 py-2 text-xs font-semibold text-[#496486]">
            {ultimosPedidos.length} registros visibles
          </div>
        </div>
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[820px] overflow-hidden rounded-[18px] text-left text-sm">
            <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.22em] text-[#496486]">
              <tr>
                <th className="px-4 py-5">Folio</th>
                <th className="px-4 py-5">Area</th>
                <th className="px-4 py-5">Chofer</th>
                <th className="px-4 py-5">Prioridad</th>
                <th className="px-4 py-5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7edf5] border-x border-b border-[#e7edf5]">
              {ultimosPedidos.map((pedido) => (
                <tr key={pedido.id} className="transition hover:bg-[#f8fbff]">
                  <td className="px-4 py-5">
                    <span className="font-bold text-[#26384f]">{pedido.folio}</span>
                  </td>
                  <td className="px-4 py-5 text-[#496486]">{pedido.areaSolicitante}</td>
                  <td className="px-4 py-5 text-[#496486]">{pedido.chofer?.nombre ?? 'Sin asignar'}</td>
                  <td className="px-4 py-5">
                    <span className="rounded-full bg-[#eef4fa] px-3 py-1 text-xs font-bold text-[#496486]">{pedido.prioridad}</span>
                  </td>
                  <td className="px-4 py-5"><StatusBadge status={pedido.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {ultimosPedidos.length === 0 && (
            <div className="rounded-[18px] border border-dashed border-[#cfe0ef] bg-[#f8fbff] p-8 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-[16px] bg-[#eaf6ff] text-[#0076bd]">
                <ClipboardCheck size={20} />
              </span>
              <p className="mt-4 text-sm font-semibold text-[#385172]">
                {cargando ? 'Cargando reportes...' : 'No hay pedidos para reportar.'}
              </p>
              <p className="mt-1 text-sm text-[#6b7f9b]">Los movimientos apareceran aqui cuando existan pedidos registrados.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

export default Reportes
