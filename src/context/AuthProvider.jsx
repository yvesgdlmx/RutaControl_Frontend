import { useEffect, useMemo, useState } from 'react'
import { iniciarSesionApi, obtenerPerfilApi } from '../services/api'
import AuthContext from './AuthContext'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('rutacontrol_token'))
  const [cargandoAuth, setCargandoAuth] = useState(Boolean(token))

  useEffect(() => {
    async function cargarPerfil() {
      if (!token) {
        setCargandoAuth(false)
        return
      }

      try {
        const datos = await obtenerPerfilApi()
        setUsuario(datos.usuario)
      } catch {
        localStorage.removeItem('rutacontrol_token')
        setToken(null)
        setUsuario(null)
      } finally {
        setCargandoAuth(false)
      }
    }

    cargarPerfil()
  }, [token])

  const iniciarSesion = async (credenciales) => {
    const datos = await iniciarSesionApi(credenciales)
    localStorage.setItem('rutacontrol_token', datos.token)
    setToken(datos.token)
    setUsuario(datos.usuario)
    return datos.usuario
  }

  const cerrarSesion = () => {
    localStorage.removeItem('rutacontrol_token')
    setToken(null)
    setUsuario(null)
  }

  const valor = useMemo(() => ({
    usuario,
    token,
    autenticado: Boolean(usuario && token),
    cargandoAuth,
    iniciarSesion,
    cerrarSesion
  }), [usuario, token, cargandoAuth])

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  )
}
