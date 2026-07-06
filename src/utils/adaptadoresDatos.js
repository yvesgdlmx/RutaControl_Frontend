export function adaptarPedido(pedido) {
  return {
    id: pedido.id,
    folio: pedido.folio,
    area: pedido.areaSolicitante,
    description: pedido.descripcion,
    priority: pedido.prioridad,
    status: pedido.estado,
    origin: pedido.origen ?? 'Sin origen',
    driverId: pedido.chofer?.id ?? pedido.chofer_id ?? '',
    driver: pedido.chofer?.nombre ?? 'Sin asignar',
    destination: pedido.destino ?? 'Sin destino',
    destinationLatitude: pedido.destinoLatitud,
    destinationLongitude: pedido.destinoLongitud,
    createdAt: new Date(pedido.createdAt).toLocaleDateString('es-MX'),
  }
}

export function adaptarRuta(ruta) {
  return {
    id: ruta.id,
    code: ruta.codigo,
    driver: ruta.chofer?.nombre ?? 'Por asignar',
    vehicle: ruta.vehiculo ?? ruta.chofer?.vehiculo ?? 'Sin unidad',
    progress: ruta.progreso,
    orders: ruta.pedidos?.length ?? 0,
    status: ruta.estado,
    eta: ruta.eta ?? 'Pendiente',
  }
}

export function adaptarChofer(chofer) {
  const estados = {
    activo: 'Disponible',
    inactivo: 'Descanso',
    descanso: 'Descanso',
  }

  return {
    id: chofer.id,
    name: chofer.nombre,
    phone: chofer.telefono ?? 'Sin telefono',
    status: estados[chofer.estado] ?? 'Disponible',
    vehicle: chofer.vehiculo ?? 'Sin asignar',
    lastLocation: 'Esperando GPS',
  }
}
