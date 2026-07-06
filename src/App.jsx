import { Navigate, Route, Routes } from 'react-router-dom'
import RutaProtegida from './components/RutaProtegida'
import { PedidosProvider } from './context/PedidosProvider'
import AdminLayout from './layouts/AdminLayout'
import Tablero from './pages/Tablero'
import Choferes from './pages/Choferes'
import Configuracion from './pages/Configuracion'
import Destinos from './pages/Destinos'
import RastreoChofer from './pages/RastreoChofer'
import IniciarSesion from './pages/IniciarSesion'
import Origenes from './pages/Origenes'
import Pedidos from './pages/Pedidos.jsx'
import Reportes from './pages/Reportes'
import Seguimiento from './pages/Seguimiento'
import Usuarios from './pages/Usuarios'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/iniciar-sesion" replace />} />
      <Route path="/iniciar-sesion" element={<IniciarSesion />} />
      <Route path="/driver-tracking" element={<Navigate to="/rastreo-chofer" replace />} />
      <Route path="/rastreo-chofer" element={<RastreoChofer />} />
      <Route element={<RutaProtegida />}>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Navigate to="/tablero" replace />} />
          <Route path="dashboard" element={<Navigate to="/tablero" replace />} />
          <Route path="tablero" element={<Tablero />} />
          <Route
            path="pedidos"
            element={
              <PedidosProvider>
                <Pedidos />
              </PedidosProvider>
            }
          />
          <Route path="origenes" element={<Origenes />} />
          <Route path="destinos" element={<Destinos />} />
          <Route path="rutas" element={<Navigate to="/destinos" replace />} />
          <Route path="seguimiento" element={<Seguimiento />} />
          <Route path="choferes" element={<Choferes />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="configuracion" element={<Configuracion />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
