import { io } from 'socket.io-client'

function resolveSocketUrl() {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL
  }

  const { origin, protocol, hostname } = window.location
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'
  const isLanIp = /^(10|172\.(1[6-9]|2\d|3[0-1])|192\.168)\./.test(hostname)

  if (isLocalhost || isLanIp) {
    return `${protocol}//${hostname}:4000`
  }

  return origin
}

export const socket = io(resolveSocketUrl(), {
  autoConnect: false,
  transports: ['websocket'],
})
