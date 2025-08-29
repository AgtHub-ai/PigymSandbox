import { Socket, io } from 'socket.io-client'

import { socketUrl } from './constants'
import { useEffect } from 'react'

export let eventsSocket: Socket | null = null

export const connectEventIO = (userId: string) => {
  if (!eventsSocket) {
    eventsSocket = io(`${socketUrl}/events`, {
      transports: ['websocket'],
      query: {
        type: 'sysUser',
        userId,
      },
    })
  }
}

export const disconnectEventIO = () => {
  if (eventsSocket) {
    eventsSocket.disconnect()
    eventsSocket = null
  }
}

export const useEventIo = (event: string, cb: (data: any) => void) => {
  useEffect(() => {
    if (eventsSocket) {
      eventsSocket.on(event, cb)
      return () => {
        eventsSocket.off(event, cb)
      }
    }
  }, [event, cb])
}

export const emitEventIo = (event: string, ...args: any[]) => {
  eventsSocket?.emit(event, ...args)
}
