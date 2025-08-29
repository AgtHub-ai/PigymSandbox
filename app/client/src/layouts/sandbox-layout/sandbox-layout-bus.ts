import { createBus } from '@/lib/bus.utils'

export const [emitSandboxLayoutEvent, useSandboxLayoutBus, sandboxLayoutBus] =
  createBus()
