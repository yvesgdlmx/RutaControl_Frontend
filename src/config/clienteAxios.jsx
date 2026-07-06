import axios from 'axios'

function obtenerUrlBackend() {
  if (import.meta.env.VITE_BACKEND_URL) {
    return import.meta.env.VITE_BACKEND_URL
  }

  const { origin, protocol, hostname } = window.location
  const esLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'
  const esIpLocal = /^(10|172\.(1[6-9]|2\d|3[0-1])|192\.168)\./.test(hostname)

  if (esLocalhost || esIpLocal) {
    return `${protocol}//${hostname}:4000`
  }

  return origin
}

const clienteAxios = axios.create({
  baseURL: `${obtenerUrlBackend()}/api`,
})

clienteAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem('rutacontrol_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default clienteAxios
