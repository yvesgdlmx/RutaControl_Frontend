import { Edit3, Plus, Trash2, UserRoundPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import Card from '../components/Card'
import StatusBadge from '../components/StatusBadge'
import { actualizarUsuarioApi, crearUsuarioApi, eliminarUsuarioApi, obtenerUsuariosApi } from '../services/api'
import { socket } from '../services/trackingSocket'

const usuarioInicial = {
  nombre: '',
  correo: '',
  telefono: '',
  rol: 'administrador',
  estado: 'activo',
  vehiculo: '',
  password: '',
}

function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [usuarioFormulario, setUsuarioFormulario] = useState(usuarioInicial)
  const [usuarioEditando, setUsuarioEditando] = useState(null)
  const [cargando, setCargando] = useState(false)

  const cargarUsuarios = async () => {
    try {
      const datos = await obtenerUsuariosApi()
      setUsuarios(datos.usuarios)
    } catch {
      setUsuarios([])
    }
  }

  useEffect(() => {
    const idCargaInicial = setTimeout(cargarUsuarios, 0)
    socket.connect()
    socket.emit('admin:join')
    socket.on('usuarios:actualizados', cargarUsuarios)

    return () => {
      clearTimeout(idCargaInicial)
      socket.off('usuarios:actualizados', cargarUsuarios)
    }
  }, [])

  const handleChange = (evento) => {
    const { name, value } = evento.target
    setUsuarioFormulario((actual) => ({ ...actual, [name]: value }))
  }

  const limpiarFormulario = () => {
    setUsuarioFormulario(usuarioInicial)
    setUsuarioEditando(null)
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()

    try {
      setCargando(true)

      if (usuarioEditando) {
        await actualizarUsuarioApi(usuarioEditando.id, usuarioFormulario)
      } else {
        await crearUsuarioApi(usuarioFormulario)
      }

      await cargarUsuarios()
      limpiarFormulario()
      await Swal.fire({
        title: usuarioEditando ? 'Usuario actualizado' : 'Usuario creado',
        text: 'La informacion se guardo correctamente.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch {
      await Swal.fire('Error', 'No se pudo guardar el usuario.', 'error')
    } finally {
      setCargando(false)
    }
  }

  const editarUsuario = (usuario) => {
    setUsuarioEditando(usuario)
      setUsuarioFormulario({
      nombre: usuario.nombre,
      correo: usuario.correo,
      telefono: usuario.telefono ?? '',
      rol: usuario.rol,
      estado: usuario.estado,
      vehiculo: usuario.vehiculo ?? '',
      password: '',
    })
  }

  const eliminarUsuario = async (usuario) => {
    const resultado = await Swal.fire({
      title: 'Eliminar usuario',
      text: `Esta accion eliminara a ${usuario.nombre}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d91f4c',
      cancelButtonColor: '#385172',
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!resultado.isConfirmed) {
      return
    }

    try {
      await eliminarUsuarioApi(usuario.id)
      await cargarUsuarios()
      await Swal.fire({
        title: 'Usuario eliminado',
        text: 'El usuario fue eliminado correctamente.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch {
      await Swal.fire('Error', 'No se pudo eliminar el usuario. Revisa si tiene pedidos o rutas asignadas.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#d8e1ec] bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">
              Sistema
            </span>
            <h1 className="mt-5 text-[30px] font-bold text-[#26384f]">Usuarios</h1>
            <p className="mt-2 text-sm text-[#3e5b84]">Administra administradores y choferes desde el backend.</p>
          </div>
          <div className="w-full rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-4 md:w-32">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#385172]">Total</p>
            <p className="mt-3 text-2xl font-bold text-[#26384f]">{usuarios.length}</p>
          </div>
        </div>
      </Card>

      <section className="grid gap-5 xl:grid-cols-[0.75fr_1.25fr]">
        <Card className="p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-[12px] bg-[#eef8ff] text-[#0076bd]">
              <UserRoundPlus size={19} />
            </span>
            <div>
              <h2 className="font-bold text-[#26384f]">{usuarioEditando ? 'Editar usuario' : 'Nuevo usuario'}</h2>
              <p className="mt-1 text-sm text-[#3e5b84]">Los registros se guardan en MySQL.</p>
            </div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <input className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="nombre" value={usuarioFormulario.nombre} onChange={handleChange} placeholder="Nombre" required />
            <input className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="correo" value={usuarioFormulario.correo} onChange={handleChange} placeholder="Correo" type="email" required />
            <input className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="telefono" value={usuarioFormulario.telefono} onChange={handleChange} placeholder="Telefono" />
            <input
              className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]"
              name="password"
              value={usuarioFormulario.password}
              onChange={handleChange}
              placeholder={usuarioEditando ? 'Nueva contrasena opcional' : 'Contrasena'}
              type="password"
              required={!usuarioEditando}
              minLength={6}
            />
            <select className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="rol" value={usuarioFormulario.rol} onChange={handleChange}>
              <option value="administrador">Administrador</option>
              <option value="chofer">Chofer</option>
            </select>
            <select className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="estado" value={usuarioFormulario.estado} onChange={handleChange}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
              <option value="descanso">Descanso</option>
            </select>
            <input className="h-11 w-full rounded-[14px] border border-[#d8e1ec] px-4 text-sm outline-none focus:border-[#0076bd]" name="vehiculo" value={usuarioFormulario.vehiculo} onChange={handleChange} placeholder="Vehiculo asignado" />
            <div className="flex gap-3">
              <button className="inline-flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-[#0076bd] px-5 text-sm font-bold text-white shadow-[0_14px_24px_rgba(0,118,189,0.22)] disabled:opacity-60" type="submit" disabled={cargando}>
                <Plus size={17} />
                {usuarioEditando ? 'Guardar cambios' : 'Crear usuario'}
              </button>
              {usuarioEditando && (
                <button className="h-[46px] rounded-[14px] border border-[#d8e1ec] px-5 text-sm font-bold text-[#385172]" type="button" onClick={limpiarFormulario}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <div className="border-b border-[#d8e1ec] p-7">
            <h2 className="text-base font-bold text-[#26384f]">Usuarios registrados</h2>
            <p className="mt-2 text-sm text-[#3e5b84]">Listado conectado a la API de usuarios.</p>
          </div>
          <div className="overflow-x-auto p-7">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-[#f6f8fb] text-[11px] font-bold uppercase tracking-[0.24em] text-[#385172]">
                <tr>
                  <th className="px-4 py-5">Nombre</th>
                  <th className="px-4 py-5">Correo</th>
                  <th className="px-4 py-5">Rol</th>
                  <th className="px-4 py-5">Estado</th>
                  <th className="px-4 py-5">Vehiculo</th>
                  <th className="px-4 py-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7edf5]">
                {usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td className="px-4 py-5 font-bold text-[#334155]">{usuario.nombre}</td>
                    <td className="px-4 py-5 text-[#334155]">{usuario.correo}</td>
                    <td className="px-4 py-5 text-[#334155]">{usuario.rol}</td>
                    <td className="px-4 py-5"><StatusBadge status={usuario.estado} /></td>
                    <td className="px-4 py-5 text-[#334155]">{usuario.vehiculo ?? 'Sin asignar'}</td>
                    <td className="px-4 py-5">
                      <div className="flex justify-end gap-2">
                        <button className="flex size-9 items-center justify-center rounded-[12px] border border-[#d8e1ec] text-[#0076bd]" type="button" onClick={() => editarUsuario(usuario)} aria-label="Editar usuario">
                          <Edit3 size={16} />
                        </button>
                        <button className="flex size-9 items-center justify-center rounded-[12px] border border-[#ffc8d4] bg-[#fff1f4] text-[#d91f4c]" type="button" onClick={() => eliminarUsuario(usuario)} aria-label="Eliminar usuario">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {usuarios.length === 0 && (
              <div className="rounded-[16px] border border-[#d8e1ec] bg-[#f8fafc] p-6 text-center text-sm font-semibold text-[#3e5b84]">
                No hay usuarios registrados.
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  )
}

export default Usuarios
