const styles = {
  Pendiente: 'bg-[#f3f6fb] text-[#496486] border-[#d7e1ed]',
  Asignado: 'bg-[#eaf6ff] text-[#0076bd] border-[#9bd8ff]',
  'En camino': 'bg-[#fff7e8] text-[#b66a00] border-[#ffd993]',
  'En sitio': 'bg-[#effaf3] text-[#087a45] border-[#a7e7c1]',
  Comprado: 'bg-[#eef2ff] text-[#3949ab] border-[#c8d2ff]',
  Entregado: 'bg-[#eafaf1] text-[#087a45] border-[#a7e7c1]',
  Cancelado: 'bg-[#fff0f3] text-[#d91f4c] border-[#ffc4d0]',
  Activa: 'bg-[#eafaf1] text-[#087a45] border-[#a7e7c1]',
  Finalizada: 'bg-[#f3f6fb] text-[#496486] border-[#d7e1ed]',
  Programada: 'bg-[#eaf6ff] text-[#0076bd] border-[#9bd8ff]',
  'En ruta': 'bg-[#fff7e8] text-[#b66a00] border-[#ffd993]',
  Disponible: 'bg-[#eafaf1] text-[#087a45] border-[#a7e7c1]',
  Descanso: 'bg-[#f3f6fb] text-[#496486] border-[#d7e1ed]',
  activo: 'bg-[#eafaf1] text-[#087a45] border-[#a7e7c1]',
  inactivo: 'bg-[#fff0f3] text-[#d91f4c] border-[#ffc4d0]',
  descanso: 'bg-[#f3f6fb] text-[#496486] border-[#d7e1ed]',
  administrador: 'bg-[#eef2ff] text-[#3949ab] border-[#c8d2ff]',
  chofer: 'bg-[#eaf6ff] text-[#0076bd] border-[#9bd8ff]',
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${styles[status] ?? styles.Pendiente}`}>
      {status}
    </span>
  )
}

export default StatusBadge
