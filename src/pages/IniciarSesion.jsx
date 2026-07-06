import { ArrowRight, Clock3, LockKeyhole, Mail, MapPin, PackageCheck, ShieldCheck, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const credencialesIniciales = {
  correo: '',
  password: ''
}

function IniciarSesion() {
  const [credenciales, setCredenciales] = useState(credencialesIniciales)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const { autenticado, cargandoAuth, iniciarSesion } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (autenticado) {
      navigate('/tablero', { replace: true })
    }
  }, [autenticado, navigate])

  const handleChange = (evento) => {
    const { name, value } = evento.target
    setCredenciales((actuales) => ({ ...actuales, [name]: value }))
    setError('')
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    try {
      setCargando(true)
      setError('')
      await iniciarSesion(credenciales)
      navigate('/tablero', { replace: true })
    } catch (authError) {
      setError(authError.message || 'No se pudo iniciar sesion.')
    } finally {
      setCargando(false)
    }
  }

  if (!cargandoAuth && autenticado) {
    return <Navigate to="/tablero" replace />
  }

  return (
    <main className="min-h-screen bg-white text-[#26384f]">
      <section className="grid min-h-screen lg:grid-cols-[0.92fr_1.08fr]">
        <div className="flex min-h-screen flex-col px-6 py-6 sm:px-10 lg:px-14">
          <div className="inline-flex w-fit items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-[#0076bd] text-white shadow-[0_10px_20px_rgba(0,118,189,0.20)]">
              <Truck size={19} />
            </span>
            <div>
              <p className="text-sm font-bold leading-none text-[#172033]">OPTIMEX</p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#6b7f9b]">Control de Rutas</p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[390px]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#eef6fc] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0076bd]">
                  <ShieldCheck size={14} />
                  Acceso seguro
                </span>
                <h1 className="mt-7 text-[30px] font-bold leading-tight text-[#172033]">Bienvenido de nuevo</h1>
                <p className="mt-3 text-sm leading-6 text-[#6b7f9b]">
                  Ingresa al centro operativo para administrar pedidos, destinos y seguimiento GPS.
                </p>
              </div>

              <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
                <label className="block">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a8ba3]">Correo</span>
                  <div className="mt-2 flex h-11 items-center gap-3 rounded-[7px] border border-[#d8e1ec] bg-[#f8fbff] px-3 transition focus-within:border-[#0076bd] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0076bd]/10">
                    <Mail size={16} className="text-[#0076bd]" />
                    <input
                      className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-[#334155] outline-none"
                      name="correo"
                      value={credenciales.correo}
                      onChange={handleChange}
                      type="email"
                      autoComplete="email"
                      required
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a8ba3]">Contrasena</span>
                  <div className="mt-2 flex h-11 items-center gap-3 rounded-[7px] border border-[#d8e1ec] bg-[#f8fbff] px-3 transition focus-within:border-[#0076bd] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0076bd]/10">
                    <LockKeyhole size={16} className="text-[#0076bd]" />
                    <input
                      className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-[#334155] outline-none"
                      name="password"
                      value={credenciales.password}
                      onChange={handleChange}
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </label>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 font-medium text-[#6b7f9b]">
                    <input className="size-3.5 rounded border-[#c8d5e5] accent-[#0076bd]" type="checkbox" defaultChecked />
                    Mantener sesion
                  </label>
                  <span className="font-semibold text-[#0076bd]">JWT 3 dias</span>
                </div>

                {error && (
                  <div className="rounded-[8px] border border-[#ffc4d0] bg-[#fff0f3] px-4 py-3 text-sm font-semibold text-[#d91f4c]">
                    {error}
                  </div>
                )}

                <button
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-[7px] bg-[#0076bd] text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.20)] transition hover:bg-[#006aa8] disabled:opacity-60"
                  type="submit"
                  disabled={cargando || cargandoAuth}
                >
                  {cargando ? 'Validando acceso...' : 'Iniciar sesion'}
                  {!cargando && <ArrowRight size={16} />}
                </button>
              </form>

              <p className="mt-7 text-center text-[11px] font-medium text-[#7a8ba3]">
                Optimex - Control de Rutas
              </p>
            </div>
          </div>

          <div className="hidden justify-between text-[11px] font-medium text-[#9aa8ba] sm:flex">
            <span>Privacidad</span>
            <span>Terminos de servicio</span>
          </div>
        </div>

        <div className="hidden p-3 lg:block">
          <div className="relative flex min-h-[calc(100vh-24px)] overflow-hidden rounded-[18px] bg-[radial-gradient(circle_at_30%_18%,rgba(255,255,255,0.44),transparent_28%),linear-gradient(145deg,#6c8df7_0%,#317be8_45%,#2457df_100%)] p-10 text-white">
            <div className="absolute inset-0 opacity-45 [background-image:linear-gradient(rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:42px_42px]" />
            <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-[#00b7ff]/20 blur-3xl" />
            <div className="absolute right-10 top-10 h-60 w-60 rounded-full bg-white/18 blur-3xl" />

            <div className="relative mx-auto flex w-full max-w-[620px] flex-col items-center justify-center">
              <div className="relative h-[430px] w-full">
                <div className="absolute left-1/2 top-16 w-[390px] -translate-x-1/2 rounded-[18px] border border-white/35 bg-white/80 p-4 text-[#26384f] shadow-[0_28px_70px_rgba(20,38,92,0.28)] backdrop-blur">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#d8e1ec]" />
                      <span className="size-2.5 rounded-full bg-[#d8e1ec]" />
                      <span className="size-2.5 rounded-full bg-[#d8e1ec]" />
                    </div>
                    <span className="rounded-full bg-[#eaf6ff] px-3 py-1 text-[10px] font-bold text-[#0076bd]">LIVE</span>
                  </div>

                  <div className="overflow-hidden rounded-[14px] border border-[#d8e1ec] bg-[#eef4fa]">
                    <div className="relative h-48">
                      <div className="absolute inset-0 [background-image:linear-gradient(#d9e6f2_1px,transparent_1px),linear-gradient(90deg,#d9e6f2_1px,transparent_1px)] [background-size:28px_28px]" />
                      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 360 190" fill="none" aria-hidden="true">
                        <path d="M34 140 C92 92 120 126 169 84 C217 44 255 70 324 36" stroke="#0076bd" strokeLinecap="round" strokeWidth="7" />
                        <path d="M34 140 C92 92 120 126 169 84 C217 44 255 70 324 36" stroke="white" strokeDasharray="9 10" strokeLinecap="round" strokeWidth="2" />
                      </svg>
                      <span className="absolute left-[38px] top-[133px] flex size-8 items-center justify-center rounded-full bg-white text-[#0076bd] shadow">
                        <MapPin size={16} />
                      </span>
                      <span className="absolute right-[27px] top-[23px] flex size-9 items-center justify-center rounded-full bg-[#0076bd] text-white shadow">
                        <Truck size={17} />
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {[
                      ['Pedidos', '24'],
                      ['Activos', '8'],
                      ['ETA', '32m']
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-[12px] bg-[#f8fbff] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a8ba3]">{label}</p>
                        <p className="mt-2 text-lg font-bold text-[#26384f]">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="absolute left-6 top-40 w-44 rounded-[16px] border border-white/45 bg-white/88 p-4 text-[#26384f] shadow-[0_18px_45px_rgba(20,38,92,0.18)] backdrop-blur">
                  <div className="flex items-center gap-2">
                    <PackageCheck size={17} className="text-[#0076bd]" />
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a8ba3]">Entregas</p>
                  </div>
                  <p className="mt-3 text-2xl font-bold">96%</p>
                  <div className="mt-3 h-2 rounded-full bg-[#e7edf5]">
                    <div className="h-2 w-[96%] rounded-full bg-[#0076bd]" />
                  </div>
                </div>

                <div className="absolute bottom-16 right-7 w-44 rounded-[16px] border border-white/45 bg-white/90 p-4 text-[#26384f] shadow-[0_18px_45px_rgba(20,38,92,0.18)] backdrop-blur">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a8ba3]">Ruta activa</p>
                    <Clock3 size={15} className="text-[#0076bd]" />
                  </div>
                  <p className="mt-3 text-sm font-bold">Zapopan - Planta Norte</p>
                  <p className="mt-1 text-xs text-[#6b7f9b]">Camioneta en camino</p>
                </div>
              </div>

              <div className="max-w-lg text-center">
                <h2 className="text-2xl font-bold">Operacion en tiempo real para cada pedido</h2>
                <p className="mt-3 text-sm leading-6 text-white/76">
                  Visualiza ubicaciones, destinos frecuentes y estados de entrega desde un solo panel administrativo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default IniciarSesion
