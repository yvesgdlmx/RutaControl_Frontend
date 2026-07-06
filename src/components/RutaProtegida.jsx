import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function RutaProtegida() {
  const { autenticado, cargandoAuth } = useAuth()

  if (cargandoAuth) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f6fb] px-4">
        <div className="rounded-[22px] border border-[#d8e1ec] bg-white px-6 py-5 text-sm font-semibold text-[#496486] shadow-[0_1px_3px_rgba(15,23,42,0.10)]">
          Validando sesion...
        </div>
      </div>
    )
  }

  if (!autenticado) {
    return <Navigate to="/iniciar-sesion" replace />
  }

  return <Outlet />
}

export default RutaProtegida
