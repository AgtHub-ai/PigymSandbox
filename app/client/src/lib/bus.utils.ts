import { EventEmitter } from './classes/event-emitter'
import { useEffect } from 'react'

export const createBus = () => {
  const bus = new EventEmitter()
  const hook = (event: string, fn: (...args: any) => any) => {
    useEffect(() => {
      bus.on(event, fn)
      return () => {
        bus.off(event, fn)
      }
    }, [event, fn])
  }
  const emit = (event: string, ...args: any[]) => {
    bus.emit(event, ...args)
  }
  return [emit, hook, bus] as const
}
