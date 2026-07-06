import { createContext, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import clienteAxios from '../config/clienteAxios'
import { socket } from '../services/trackingSocket'
import { adaptarPedido } from '../utils/adaptadoresDatos'

const PedidosContext = createContext()

const pedidoInicial = {
  descripcion: '',
  areaSolicitante: '',
  prioridad: 'Media',
  estado: 'Pendiente',
  origen: '',
  destinoId: '',
  destino: '',
  destinoLatitud: '',
  destinoLongitud: '',
  usuarioSolicitante: 'Administrador',
  chofer_id: '',
}

export const PedidosProvider = ({ children }) => {
  const [pedidos, setPedidos] = useState([])
  const [origenes, setOrigenes] = useState([])
  const [destinos, setDestinos] = useState([])
  const [choferes, setChoferes] = useState([])
  const [pedidoFormulario, setPedidoFormulario] = useState(pedidoInicial)
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null)
  const [modalFormularioActivo, setModalFormularioActivo] = useState(false)
  const [modalDetalleActivo, setModalDetalleActivo] = useState(false)
  const [modoFormulario, setModoFormulario] = useState('crear')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  const obtenerPedidos = async () => {
    try {
      const { data } = await clienteAxios.get('/pedidos')
      setPedidos(data.pedidos.map(adaptarPedido))
      setError(null)
    } catch (errorPeticion) {
      console.error('Error al obtener pedidos:', errorPeticion)
      setPedidos([])
      setError('No se pudieron cargar los pedidos desde el backend.')
    } finally {
      setCargando(false)
    }
  }

  const obtenerOrigenes = async () => {
    try {
      const { data } = await clienteAxios.get('/origenes')
      setOrigenes(data.origenes)
    } catch (errorPeticion) {
      console.error('Error al obtener origenes:', errorPeticion)
      setOrigenes([])
    }
  }

  const obtenerDestinos = async () => {
    try {
      const { data } = await clienteAxios.get('/destinos')
      setDestinos(data.destinos)
    } catch (errorPeticion) {
      console.error('Error al obtener destinos:', errorPeticion)
      setDestinos([])
    }
  }

  const obtenerChoferes = async () => {
    try {
      const { data } = await clienteAxios.get('/choferes')
      setChoferes(data.choferes)
    } catch (errorPeticion) {
      console.error('Error al obtener choferes:', errorPeticion)
      setChoferes([])
    }
  }

  useEffect(() => {
    const idCargaInicial = setTimeout(() => {
      obtenerPedidos()
      obtenerOrigenes()
      obtenerDestinos()
      obtenerChoferes()
    }, 0)
    socket.connect()
    socket.emit('admin:join')
    socket.on('pedidos:actualizados', obtenerPedidos)
    socket.on('origenes:actualizados', obtenerOrigenes)
    socket.on('destinos:actualizados', obtenerDestinos)
    socket.on('choferes:actualizados', obtenerChoferes)

    return () => {
      clearTimeout(idCargaInicial)
      socket.off('pedidos:actualizados', obtenerPedidos)
      socket.off('origenes:actualizados', obtenerOrigenes)
      socket.off('destinos:actualizados', obtenerDestinos)
      socket.off('choferes:actualizados', obtenerChoferes)
    }
  }, [])

  const abrirModalCrear = () => {
    setModoFormulario('crear')
    setPedidoSeleccionado(null)
    setPedidoFormulario(pedidoInicial)
    setModalFormularioActivo(true)
  }

  const abrirModalDetalle = (pedido) => {
    setPedidoSeleccionado(pedido)
    setModalDetalleActivo(true)
  }

  const abrirModalEditar = (pedido) => {
    setModoFormulario('editar')
    setPedidoSeleccionado(pedido)
    setPedidoFormulario({
      descripcion: pedido.description,
      areaSolicitante: pedido.area,
      prioridad: pedido.priority,
      estado: pedido.status,
      origen: pedido.origin === 'Sin origen' ? '' : pedido.origin,
      destinoId: '',
      destino: pedido.destination === 'Sin destino' ? '' : pedido.destination,
      destinoLatitud: pedido.destinationLatitude ?? '',
      destinoLongitud: pedido.destinationLongitude ?? '',
      usuarioSolicitante: 'Administrador',
      chofer_id: pedido.driverId ? String(pedido.driverId) : '',
    })
    setModalFormularioActivo(true)
  }

  const cerrarModalDetalle = () => {
    setModalDetalleActivo(false)
    setPedidoSeleccionado(null)
  }

  const cerrarModalFormulario = () => {
    setModalFormularioActivo(false)
    setPedidoSeleccionado(null)
    setPedidoFormulario(pedidoInicial)
  }

  const actualizarCampoFormulario = (evento) => {
    const { name, value } = evento.target
    setPedidoFormulario((actual) => ({ ...actual, [name]: value }))
  }

  const seleccionarDestinoGuardado = (evento) => {
    const destino = destinos.find((item) => String(item.id) === evento.target.value)

    if (!destino) {
      setPedidoFormulario((actual) => ({
        ...actual,
        destinoId: '',
        destino: '',
        destinoLatitud: '',
        destinoLongitud: '',
      }))
      return
    }

    setPedidoFormulario((actual) => ({
      ...actual,
      destinoId: String(destino.id),
      destino: destino.nombre,
      destinoLatitud: destino.latitud ?? '',
      destinoLongitud: destino.longitud ?? '',
    }))
  }

  const seleccionarDestinoMapa = ({ lat, lng }) => {
    setPedidoFormulario((actual) => ({
      ...actual,
      destinoId: '',
      destinoLatitud: lat.toFixed(7),
      destinoLongitud: lng.toFixed(7),
    }))
  }

  const guardarPedido = async (evento) => {
    evento.preventDefault()

    try {
      setCargando(true)
      const latitudTexto = String(pedidoFormulario.destinoLatitud ?? '').trim()
      const longitudTexto = String(pedidoFormulario.destinoLongitud ?? '').trim()

      if (!latitudTexto || !longitudTexto) {
        await Swal.fire('Destino requerido', 'Selecciona una ubicacion con el buscador, marcala en el mapa o captura coordenadas validas antes de guardar el pedido.', 'info')
        return
      }

      const latitudDestino = Number(latitudTexto)
      const longitudDestino = Number(longitudTexto)

      if (!Number.isFinite(latitudDestino) || !Number.isFinite(longitudDestino) || latitudDestino < -90 || latitudDestino > 90 || longitudDestino < -180 || longitudDestino > 180) {
        await Swal.fire('Coordenadas invalidas', 'Revisa la latitud y longitud del destino antes de guardar el pedido.', 'info')
        return
      }

      const payload = {
        ...pedidoFormulario,
        origen: pedidoFormulario.origen.trim() || null,
        destino: pedidoFormulario.destino.trim() || null,
        destinoLatitud: latitudDestino,
        destinoLongitud: longitudDestino,
        chofer_id: pedidoFormulario.chofer_id || null,
      }

      if (modoFormulario === 'editar' && pedidoSeleccionado) {
        await clienteAxios.put(`/pedidos/${pedidoSeleccionado.id}`, payload)
      } else {
        await clienteAxios.post('/pedidos', payload)
      }

      await obtenerPedidos()
      cerrarModalFormulario()
      await Swal.fire({
        title: modoFormulario === 'editar' ? 'Pedido actualizado' : 'Pedido creado',
        text: 'La informacion se guardo correctamente.',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (errorPeticion) {
      console.error('Error al guardar pedido:', errorPeticion)
      const mensaje = errorPeticion.response?.data?.msg || 'No se pudo guardar el pedido.'
      setError(mensaje)
      await Swal.fire('Error', mensaje, 'error')
    } finally {
      setCargando(false)
    }
  }

  const guardarOrigenFormulario = async () => {
    const nombre = pedidoFormulario.origen.trim()

    if (!nombre) {
      await Swal.fire('Origen requerido', 'Escribe o selecciona un origen para guardarlo.', 'info')
      return
    }

    try {
      setCargando(true)
      await clienteAxios.post('/origenes', { nombre })
      await obtenerOrigenes()
      await Swal.fire({
        title: 'Origen guardado',
        text: 'Ya puedes reutilizar este origen en otros pedidos.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch (errorPeticion) {
      console.error('Error al guardar origen:', errorPeticion)
      await Swal.fire('Error', 'No se pudo guardar el origen.', 'error')
    } finally {
      setCargando(false)
    }
  }

  const eliminarPedido = async (pedido) => {
    const resultado = await Swal.fire({
      title: 'Eliminar pedido',
      text: `Esta accion eliminara el pedido ${pedido.folio}.`,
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
      setCargando(true)
      await clienteAxios.delete(`/pedidos/${pedido.id}`)
      await obtenerPedidos()
      await Swal.fire({
        title: 'Pedido eliminado',
        text: 'El pedido fue eliminado correctamente.',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (errorPeticion) {
      console.error('Error al eliminar pedido:', errorPeticion)
      setError('No se pudo eliminar el pedido.')
      await Swal.fire('Error', 'No se pudo eliminar el pedido.', 'error')
    } finally {
      setCargando(false)
    }
  }

  const pedidosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()

    if (!texto) {
      return pedidos
    }

    return pedidos.filter((pedido) => [
      pedido.folio,
      pedido.area,
      pedido.description,
      pedido.origin,
      pedido.destination,
      pedido.driver,
      pedido.status,
    ].some((valor) => String(valor).toLowerCase().includes(texto)))
  }, [busqueda, pedidos])

  return (
    <PedidosContext.Provider
      value={{
        pedidos,
        origenes,
        destinos,
        choferes,
        pedidosFiltrados,
        pedidoFormulario,
        pedidoSeleccionado,
        modalFormularioActivo,
        modalDetalleActivo,
        modoFormulario,
        busqueda,
        cargando,
        error,
        setBusqueda,
        obtenerPedidos,
        abrirModalCrear,
        abrirModalDetalle,
        abrirModalEditar,
        cerrarModalDetalle,
        cerrarModalFormulario,
        actualizarCampoFormulario,
        seleccionarDestinoGuardado,
        seleccionarDestinoMapa,
        guardarPedido,
        guardarOrigenFormulario,
        eliminarPedido,
      }}
    >
      {children}
    </PedidosContext.Provider>
  )
}

export default PedidosContext
