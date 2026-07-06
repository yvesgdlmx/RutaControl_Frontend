import {
  BarChart3,
  ChevronRight,
  ClipboardList,
  MapPin,
  LogOut,
  MapPinned,
  PackageCheck,
  Settings,
  Truck,
  UserRoundPlus,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const groups = [
  {
    title: 'GENERAL',
    items: [
      { to: '/tablero', label: 'Dashboard', icon: BarChart3 },
      { to: '/pedidos', label: 'Pedidos', icon: ClipboardList },
    ],
  },
  {
    title: 'OPERACION',
    items: [
      { to: '/destinos', label: 'Destinos', icon: MapPin },
      { to: '/origenes', label: 'Origenes', icon: MapPin },
      { to: '/seguimiento', label: 'Seguimiento', icon: MapPinned },
      { to: '/choferes', label: 'Choferes', icon: Users },
    ],
  },
  {
    title: 'SISTEMA',
    items: [
      { to: '/reportes', label: 'Reportes', icon: PackageCheck },
      { to: '/usuarios', label: 'Usuarios', icon: UserRoundPlus },
      { to: '/configuracion', label: 'Configuracion', icon: Settings },
    ],
  },
]

function AdminLayout() {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const iniciales = usuario?.nombre
    ?.split(' ')
    .map((parte) => parte[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AD'

  const handleCerrarSesion = () => {
    cerrarSesion()
    navigate('/iniciar-sesion', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-[#334155]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[255px] rounded-r-[18px] bg-[#0076bd] text-white lg:flex lg:flex-col">
        <div className="px-5 py-5">
          <div className="rounded-[16px] border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-[13px] bg-[#e8f6ff] text-[#0076bd]">
                <Truck size={21} />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold leading-none">Optimex</div>
                <div className="mt-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#d9f0ff]">Control de Rutas</div>
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5">
          {groups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-3 px-2 text-[12px] font-medium uppercase text-[#d2ecff]">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `group flex h-[36px] items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-[#005f99] text-white'
                          : 'text-[#eef9f7] hover:bg-white/10'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="text-[#d9f0ff]" size={17} />
                      {item.label}
                    </span>
                    <ChevronRight className="text-[#cdeaff]" size={16} />
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4">
          <div className="rounded-[18px] border border-white/10 bg-[#006aa8] p-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-[#e8f6ff] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0076bd]">
                Sesion activa
              </span>
              <span className="size-2.5 rounded-full bg-[#35d09f]" />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#005f99] text-sm font-bold text-white">
                {iniciales}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{usuario?.nombre ?? 'Admin Optimex'}</p>
                <p className="text-xs capitalize text-[#d9f0ff]">{usuario?.rol ?? 'administrador'}</p>
              </div>
              <button className="flex size-9 items-center justify-center rounded-[12px] border border-white/10 bg-white/[0.04] text-[#d9f0ff] transition hover:bg-white/10 hover:text-white" type="button" onClick={handleCerrarSesion} aria-label="Cerrar sesion">
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[255px]">
        <main className="px-4 py-12 lg:px-14">
          <Outlet />
        </main>
      </div>

      <div className="fixed left-4 top-4 z-30 rounded-md bg-[#0076bd] p-2 text-white shadow lg:hidden">
        <Truck size={20} />
      </div>
    </div>
  )
}

export default AdminLayout
